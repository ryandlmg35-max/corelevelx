import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Crosshair, Minus, Plus, ShoppingCart, Zap, ArrowLeft, Users, Loader2 } from "lucide-react";
import { getProduct, productImages, type Product } from "../lib/products";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { createCheckout } from "@/lib/checkout.functions";
import { CheckoutDialog, type BuyerDetails } from "@/components/CheckoutDialog";
import logoAsset from "../assets/corelevel-logo.webp.asset.json";


export const Route = createFileRoute("/product/$slug")({
  loader: ({ params }) => {
    const product = getProduct(params.slug);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.product.name} — Corelevel` : "Product — Corelevel";
    const desc = loaderData?.product.description ?? "Private CS2 cheats.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
      ],
    };
  },
  component: ProductPage,
  notFoundComponent: () => (
    <div className="min-h-screen grid place-items-center text-foreground">
      <div className="text-center">
        <h1 className="font-display text-3xl mb-2">Product not found</h1>
        <Link to="/" className="text-primary hover:underline">Back home</Link>
      </div>
    </div>
  ),
});

const gradientMap: Record<Product["icon"], string> = {
  wallhack: "from-orange-600/30 to-zinc-900/40",
  "web-radar": "from-indigo-700/40 to-violet-900/30",
  "full-package": "from-blue-600/30 to-zinc-900/40",
  spoofer: "from-green-600/30 to-zinc-900/40",
  "custom-build": "from-violet-700/40 to-zinc-950/60",
};

function ProductPage() {
  const { product } = Route.useLoaderData() as { product: Product };
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const checkout = useServerFn(createCheckout);
  const [variantIdx, setVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [buying, setBuying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const active = product.variants?.[variantIdx];
  const price = active?.price ?? product.basePrice;
  const stock = active?.stock ?? product.stock;

  function handleBuy() {
    setPayError(null);
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    setFormOpen(true);
  }

  async function handleConfirm(details: BuyerDetails) {
    setPayError(null);
    setBuying(true);
    try {
      const res = await checkout({
        data: {
          slug: product.slug,
          variantName: active?.name ?? null,
          quantity: qty,
          ...details,
        },
      });
      window.location.href = res.checkoutUrl;
    } catch (err) {
      setPayError(err instanceof Error ? err.message : "Erro ao iniciar o pagamento.");
      setBuying(false);
    }
  }

  return (
    <div className="min-h-screen text-foreground">
      {/* Announcement */}
      <div className="bg-primary/90 text-primary-foreground text-center text-sm py-2 px-4 font-medium">
        {t("announce")}
      </div>

      {/* Nav */}
      <header className="border-b border-border/60 backdrop-blur-md bg-background/70 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoAsset.url} alt="Corelevel Cheats" className="h-10 w-auto" />
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition">{t("nav.home")}</Link>
            <Link to="/" hash="products" className="hover:text-foreground transition">{t("nav.products")}</Link>
            <Link to="/" hash="login" className="hover:text-foreground transition">{t("nav.login")}</Link>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Link to="/" hash="login" className="text-sm px-4 py-2 rounded-md border border-primary/50 text-foreground hover:bg-primary/10 transition">
              {t("nav.signin")}
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition mb-6">
          <ArrowLeft className="w-4 h-4" /> {t("product.back")}
        </Link>


        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Image */}
          <div className={`aspect-square rounded-2xl border border-border overflow-hidden relative bg-gradient-to-br ${gradientMap[product.icon]} flex items-center justify-center`}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,oklch(0.03_0.01_270)_100%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.2_0.02_270/0.3)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.2_0.02_270/0.3)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <img
              src={productImages[product.icon]}
              alt={product.name}
              className="max-h-[85%] max-w-[85%] object-contain relative z-10 drop-shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
            />
            <Crosshair className="absolute top-4 right-4 w-5 h-5 text-primary/60" />
            <div className="absolute bottom-4 left-4 font-display text-xs tracking-widest text-foreground/60">
              CORELEVEL // {product.slug.toUpperCase()}
            </div>
          </div>

          {/* Details */}
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/5 text-xs text-primary mb-4">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              {stock}
            </div>
            <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">{product.name}</h1>

            {product.bullets ? (
              <ul className="space-y-2 mb-6 text-muted-foreground">
                {product.bullets.map((b) => (
                  <li key={b} className="flex gap-2">
                    <span className="text-primary mt-1">›</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground mb-6 leading-relaxed">{product.description}</p>
            )}

            <div className="flex items-baseline gap-3 mb-6">
              <span className="font-display text-4xl font-bold text-primary">{price}</span>
              <span className="text-sm text-muted-foreground">{price} {t("product.each")}</span>
            </div>

            {product.variants && (
              <div className="mb-6">
                <label className="text-xs uppercase tracking-wider text-muted-foreground mb-3 block">{t("product.variant")}</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {product.variants.map((v, i) => {
                    const activeSel = i === variantIdx;
                    return (
                      <button
                        key={v.name}
                        onClick={() => setVariantIdx(i)}
                        className={`text-left rounded-lg border p-3 transition ${
                          activeSel
                            ? "border-primary bg-primary/10"
                            : "border-border hover:border-primary/40 bg-card"
                        }`}
                      >
                        <div className="font-medium text-sm">{v.name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{v.stock}</div>
                        <div className="text-primary text-sm font-semibold mt-1">{v.price}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mb-6">
              <label className="text-xs uppercase tracking-wider text-muted-foreground mb-3 block">{t("product.quantity")}</label>
              <div className="inline-flex items-center border border-border rounded-lg bg-card">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-3 hover:bg-primary/10 transition"
                  aria-label="Decrease"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-14 text-center font-medium">{qty}</span>
                <button
                  onClick={() => setQty((q) => q + 1)}
                  className="p-3 hover:bg-primary/10 transition"
                  aria-label="Increase"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {payError && <p className="text-sm text-red-400 mb-3">{payError}</p>}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleBuy}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-lg border border-primary text-primary hover:bg-primary/10 transition font-medium"
              >
                <ShoppingCart className="w-4 h-4" /> {t("product.cart")}
              </button>
              <button
                onClick={handleBuy}
                disabled={buying}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition font-medium disabled:opacity-60"
              >
                {buying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}{" "}
                {t("product.buy")}
              </button>
            </div>


            <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="w-4 h-4 text-primary" />
              <span>{t("product.viewing")}</span>
            </div>
          </div>
        </div>
      </div>

      <CheckoutDialog
        open={formOpen}
        defaultEmail={user?.email ?? ""}
        loading={buying}
        error={payError}
        onClose={() => !buying && setFormOpen(false)}
        onSubmit={handleConfirm}
      />

      <footer className="border-t border-border/60 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} corelevel-cheats. All rights reserved.</span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground transition">Terms of Service</a>
            <a href="#" className="hover:text-foreground transition">Privacy Policy</a>
            <a href="#" className="hover:text-foreground transition">Refund Policy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
