import { createFileRoute } from "@tanstack/react-router";

type MpPayment = {
  id: number | string;
  status: string;
  external_reference?: string | null;
};

const STATUS_MAP: Record<string, string> = {
  approved: "approved",
  authorized: "approved",
  pending: "pending",
  in_process: "in_process",
  in_mediation: "in_process",
  rejected: "rejected",
  cancelled: "cancelled",
  refunded: "refunded",
  charged_back: "refunded",
};

export const Route = createFileRoute("/api/public/mercadopago/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const accessToken = process.env["MERCADOPAGO_ACCESS_TOKEN"];
        if (!accessToken) return new Response("not configured", { status: 503 });

        let paymentId: string | null = null;
        try {
          const url = new URL(request.url);
          paymentId = url.searchParams.get("data.id") ?? url.searchParams.get("id");
          const raw = await request.text();
          if (!paymentId && raw) {
            const body = JSON.parse(raw) as { data?: { id?: string }; id?: string; type?: string };
            paymentId = body.data?.id ?? (body.type === "payment" ? String(body.id ?? "") : null);
          }
        } catch {
          /* corpo vazio ou inválido */
        }

        if (!paymentId) return new Response("ok");

        // Fonte de verdade: consultar o pagamento na API do Mercado Pago
        const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) {
          console.error(`MP payment lookup failed [${res.status}]: ${await res.text()}`);
          return new Response("lookup failed", { status: 202 });
        }

        const payment = (await res.json()) as MpPayment;
        const orderId = payment.external_reference;
        if (!orderId) return new Response("ok");

        const status = STATUS_MAP[payment.status] ?? "pending";
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { error } = await supabaseAdmin
          .from("orders")
          .update({ status: status as never, mp_payment_id: String(payment.id) })
          .eq("id", orderId);

        if (error) console.error("Falha ao atualizar pedido:", error.message);
        return new Response("ok");
      },
      GET: async () => new Response("ok"),
    },
  },
});
