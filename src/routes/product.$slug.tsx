import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, Radar, Package, Cpu, Wrench, Crosshair, Minus, Plus, ShoppingCart, Zap, ArrowLeft, Users } from "lucide-react";
import { getProduct, type Product } from "../lib/products";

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

const iconMap = {
  wallhack: Eye,
  "web-radar": Radar,
  "full-package": Package,
  spoofer: Cpu,
  "custom-build": Wrench,
} as const;

const gradientMap: Record<Product["icon"], string> = {
  wallhack: "from-violet-600/40 to-fuchsia-600/20",
  "web-radar": "from-indigo-600/40 to-violet-600/20",
  "full-package": "from-purple-600/40 to-indigo-600/20",
  spoofer: "from-fuchsia-600/40 to-purple-600/20",
  "custom-build": "from-violet-500/40 to-indigo-500/20",
};

function ProductPage() {
  const { product } = Route.useLoaderData() as { product: Product };
  const Icon = iconMap[product.icon];
  const [variantIdx, setVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);

  const active = product.variants?.[variantIdx];
  const price = active?.price ?? product.basePrice;
  const stock = active?.stock ?? product.stock;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Announcement */}
      <div className="bg-primary/90 text-primary-foreground text-center text-sm py-2 px-4 font-medium">
        💥 New Products Available Now! &nbsp;·&nbsp; 🔥 Limited Time Offers &nbsp;·&nbsp; ⌛ Purchase Now
      </div>

      {/* Nav */}
      <header className="border-b border-border/60 backdrop-blur-md bg-background/70 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-md bg-gradient-to-br from-primary to-fuchsia-500 grid place-items-center font-display font-bold">
              C
            </div>
            <span className="font-display text-xl tracking-wider">CORELEVEL</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition">Home</Link>
            <Link to="/" hash="products" className="hover:text-foreground transition">Products</Link>
            <a href="#status" className="hover:text-foreground transition">Status</a>
            <Link to="/" hash="login" className="hover:text-foreground transition">Login</Link>
          </nav>
          <Link to="/" hash="login" className="text-sm px-4 py-2 rounded-md border border-primary/50 text-foreground hover:bg-primary/10 transition">
            Sign In
          </Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to products
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Image */}
          <div className={`aspect-square rounded-2xl border border-border overflow-hidden relative bg-gradient-to-br ${gradientMap[product.icon]} flex items-center justify-center`}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,oklch(0.03_0.01_270)_100%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.2_0.02_270/0.3)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.2_0.02_270/0.3)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <Icon className="w-48 h-48 text-foreground/80 relative z-10" />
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
              <span className="text-sm text-muted-foreground">{price} each</span>
            </div>

            {product.variants && (
              <div className="mb-6">
                <label className="text-xs uppercase tracking-wider text-muted-foreground mb-3 block">Variant</label>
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
              <label className="text-xs uppercase tracking-wider text-muted-foreground mb-3 block">Quantity</label>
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

            <div className="flex flex-col sm:flex-row gap-3">
              <button className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-lg border border-primary text-primary hover:bg-primary/10 transition font-medium">
                <ShoppingCart className="w-4 h-4" /> Add to Cart
              </button>
              <button className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition font-medium">
                <Zap className="w-4 h-4" /> Buy Now
              </button>
            </div>

            <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="w-4 h-4 text-primary" />
              <span>2 people are currently viewing this product.</span>
            </div>
          </div>
        </div>
      </div>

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
