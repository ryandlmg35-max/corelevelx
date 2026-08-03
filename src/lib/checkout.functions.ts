import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getProduct } from "@/lib/products";
import { parseBRL } from "@/lib/price";

const checkoutSchema = z.object({
  slug: z.string().min(1).max(60),
  variantName: z.string().max(60).nullable().optional(),
  quantity: z.number().int().min(1).max(20),
  buyerEmail: z.string().trim().email().max(255),
  buyerPhone: z.string().trim().min(8).max(30),
  buyerDiscord: z.string().trim().min(2).max(60),
});

export const createCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => checkoutSchema.parse(data))
  .handler(async ({ data, context }) => {
    const accessToken = process.env["MERCADOPAGO_ACCESS_TOKEN"];
    if (!accessToken) throw new Error("Mercado Pago não está configurado.");

    const product = getProduct(data.slug);
    if (!product) throw new Error("Produto não encontrado.");

    const variant = data.variantName
      ? product.variants?.find((v) => v.name === data.variantName)
      : undefined;
    if (data.variantName && !variant) throw new Error("Variante inválida.");

    // Preço sempre calculado no servidor
    const unitAmount = parseBRL(variant?.price ?? product.basePrice);
    if (unitAmount <= 0) throw new Error("Preço inválido.");
    const total = Number((unitAmount * data.quantity).toFixed(2));

    const origin =
      getRequestHeader("origin") ??
      (getRequestHeader("referer") ? new URL(getRequestHeader("referer")!).origin : undefined) ??
      `https://${getRequestHeader("host") ?? "localhost:8080"}`;

    const title = variant ? `${product.name} — ${variant.name}` : product.name;

    const { data: order, error } = await context.supabase
      .from("orders")
      .insert({
        user_id: context.userId,
        product_slug: product.slug,
        product_name: product.name,
        variant_name: variant?.name ?? null,
        quantity: data.quantity,
        unit_amount: unitAmount,
        total_amount: total,
        buyer_email: data.buyerEmail,
        buyer_phone: data.buyerPhone,
        buyer_discord: data.buyerDiscord,
      })
      .select("id")
      .single();

    if (error || !order) throw new Error("Não foi possível registrar o pedido.");

    const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        items: [
          {
            id: product.slug,
            title,
            quantity: data.quantity,
            unit_price: unitAmount,
            currency_id: "BRL",
          },
        ],
        payer: { email: data.buyerEmail },
        external_reference: order.id,
        back_urls: {
          success: `${origin}/pagamento?status=success&order=${order.id}`,
          pending: `${origin}/pagamento?status=pending&order=${order.id}`,
          failure: `${origin}/pagamento?status=failure&order=${order.id}`,
        },
        auto_return: "approved",
        notification_url: `${origin}/api/public/mercadopago/webhook`,
        statement_descriptor: "CORELEVEL",
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`Mercado Pago preference failed [${res.status}]: ${body}`);
      throw new Error("Falha ao iniciar o pagamento no Mercado Pago.");
    }

    const pref = (await res.json()) as { id: string; init_point?: string };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("orders").update({ mp_preference_id: pref.id }).eq("id", order.id);

    if (!pref.init_point) throw new Error("Checkout indisponível no momento.");

    return { orderId: order.id as string, checkoutUrl: pref.init_point };
  });

export const listMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("orders")
      .select("id, product_name, variant_name, quantity, total_amount, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Não foi possível carregar seus pedidos.");
    return data ?? [];
  });
