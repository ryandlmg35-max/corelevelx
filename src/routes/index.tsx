import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Zap, ShieldCheck, Headphones, Package, Crosshair, ArrowRight } from "lucide-react";
import { productImages } from "../lib/products";

export const Route = createFileRoute("/")({
  component: Index,
});

type Product = {
  slug: keyof typeof productImages;
  name: string;
  price: string;
  stock: string;
  gradient: string;
};

const products: Product[] = [
  { slug: "wallhack", name: "Wallhack", price: "R$600,00 - R$4.000,00", stock: "143 In Stock", gradient: "from-orange-600/30 to-zinc-900/40" },
  { slug: "web-radar", name: "Web Radar", price: "R$800,00 - R$5.500,00", stock: "110 In Stock", gradient: "from-indigo-700/40 to-violet-900/30" },
  { slug: "full-package", name: "Full Package", price: "R$1.500,00 - R$6.500,00", stock: "86 In Stock", gradient: "from-blue-600/30 to-zinc-900/40" },
  { slug: "spoofer", name: "Spoofer", price: "R$300,00", stock: "27 In Stock", gradient: "from-green-600/30 to-zinc-900/40" },
  { slug: "custom-build", name: "Custom Build", price: "R$2.500,00", stock: "In Stock", gradient: "from-violet-700/40 to-zinc-950/60" },
];

const features = [
  { icon: Zap, title: "Instant Delivery", text: "All products are delivered instantly after payment for the best experience." },
  { icon: ShieldCheck, title: "Secure Payments", text: "We use the latest technology to keep your payments secure and your data safe." },
  { icon: Headphones, title: "24/7 Support", text: "Our support team is available around the clock to help with any issues." },
  { icon: Package, title: "Huge Selection", text: "A wide selection of products so you can find exactly what you need." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Announcement bar */}
      <div className="bg-primary/90 text-primary-foreground text-center text-sm py-2 px-4 font-medium">
        💥 New Products Available Now! &nbsp;·&nbsp; 🔥 Limited Time Offers &nbsp;·&nbsp; ⌛ Purchase Now
      </div>

      {/* Nav */}
      <header className="border-b border-border/60 backdrop-blur-md bg-background/70 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <a href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-md bg-gradient-to-br from-primary to-fuchsia-500 grid place-items-center font-display font-bold">
              C
            </div>
            <span className="font-display text-xl tracking-wider">CORELEVEL</span>
          </a>
          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#products" className="hover:text-foreground transition">Products</a>
            <a href="#features" className="hover:text-foreground transition">Features</a>
            <a href="#login" className="hover:text-foreground transition">Login</a>
          </nav>
          <a href="#login" className="text-sm px-4 py-2 rounded-md border border-primary/50 text-foreground hover:bg-primary/10 transition">
            Sign In
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-primary/20 blur-[160px]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,oklch(0.2_0.02_270/0.4)_1px,transparent_1px),linear-gradient(to_bottom,oklch(0.2_0.02_270/0.4)_1px,transparent_1px)] bg-[size:60px_60px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        </div>

        <div className="max-w-4xl mx-auto text-center px-6 py-24 md:py-32">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/5 text-xs text-primary mb-6">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Undetected since 2025
          </div>
          <h1 className="font-display text-4xl md:text-6xl font-bold leading-tight mb-6">
            Welcome to <span className="text-gradient">Corelevel</span> — Private cheat for FaceIT CS2 | Faceit Cheats
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-10">
            Private cheats for Counter-Strike 2 with full bypass of FaceIT Anti-cheat client, Gamersclub, ESEA, Perfect World and 5eplay. Aim, Wallhack, Skinchanger, Radar. Spoofer for bypassing hardware bans.
          </p>

          {/* Search */}
          <div className="max-w-xl mx-auto relative mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search for products..."
              className="w-full pl-12 pr-4 py-4 bg-card border border-border rounded-lg focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition"
            />
          </div>

          <a
            href="#products"
            className="inline-flex items-center gap-2 px-8 py-3 rounded-lg border border-primary text-primary hover:bg-primary hover:text-primary-foreground transition font-medium"
          >
            View Products <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* Categories / Products */}
      <section id="products" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="font-display text-3xl md:text-4xl font-bold mb-3">Browse Categories</h2>
          <div className="w-24 h-1 bg-primary mx-auto rounded-full" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((p) => {
            return (
              <Link
                key={p.slug}
                to="/product/$slug"
                params={{ slug: p.slug }}
                className="group relative bg-card border border-border rounded-xl overflow-hidden hover:border-primary/60 transition-all hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_oklch(0.62_0.22_275/0.4)]"
              >
                <div className={`aspect-[4/3] bg-gradient-to-br ${p.gradient} relative flex items-center justify-center p-4`}>
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,oklch(0.03_0.01_270)_100%)]" />
                  <img
                    src={productImages[p.slug]}
                    alt={p.name}
                    className="max-h-full max-w-full object-contain relative z-10 drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)] group-hover:scale-105 transition-transform"
                    loading="lazy"
                  />
                  <Crosshair className="absolute top-3 right-3 w-4 h-4 text-primary/60" />
                </div>
                <div className="p-5">
                  <h3 className="font-display text-lg font-semibold mb-1">{p.name}</h3>
                  <p className="text-primary font-medium mb-3">{p.price}</p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{p.stock}</span>
                    <span className="text-primary opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-1">
                      View Details <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-border/60 bg-card/30">
        <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="text-center">
                <div className="w-14 h-14 mx-auto mb-4 rounded-lg bg-primary/10 border border-primary/30 grid place-items-center">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Login */}
      <section id="login" className="max-w-md mx-auto px-6 py-20">
        <div className="bg-card border border-border rounded-xl p-8">
          <h3 className="font-display text-2xl font-semibold text-center mb-2">Log in to Your Account</h3>
          <p className="text-sm text-muted-foreground text-center mb-6">
            We'll send you a one-time password to your email.
          </p>
          <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground">Email Address</label>
              <input
                type="email"
                className="mt-1 w-full px-4 py-3 bg-background border border-border rounded-md focus:outline-none focus:border-primary/60 transition"
                placeholder="you@example.com"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition font-medium"
            >
              Continue
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-gradient-to-br from-primary to-fuchsia-500 grid place-items-center text-xs font-display font-bold">
              C
            </div>
            <span>© {new Date().getFullYear()} Corelevel. All rights reserved.</span>
          </div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground transition">Terms</a>
            <a href="#" className="hover:text-foreground transition">Privacy</a>
            <a href="#" className="hover:text-foreground transition">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
