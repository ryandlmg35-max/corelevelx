import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, LogOut, Loader2, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { listMyOrders } from "@/lib/checkout.functions";
import { formatBRL } from "@/lib/price";
import logoAsset from "../../assets/corelevel-logo.webp.asset.json";

type Order = {
  id: string;
  product_name: string;
  variant_name: string | null;
  quantity: number;
  total_amount: number;
  status: string;
  created_at: string;
};

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  approved: { label: "Aprovado", className: "text-green-400 border-green-400/40" },
  pending: { label: "Pendente", className: "text-yellow-400 border-yellow-400/40" },
  in_process: { label: "Em análise", className: "text-yellow-400 border-yellow-400/40" },
  rejected: { label: "Recusado", className: "text-red-400 border-red-400/40" },
  cancelled: { label: "Cancelado", className: "text-red-400 border-red-400/40" },
  refunded: { label: "Reembolsado", className: "text-muted-foreground border-border" },
};


export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({
    meta: [
      { title: "Minha conta | Corelevel Cheats" },
      { name: "description", content: "Gerencie seu perfil e suas licenças Corelevel para Counter-Strike 2." },
      { property: "og:title", content: "Minha conta | Corelevel Cheats" },
      { property: "og:description", content: "Gerencie seu perfil e suas licenças Corelevel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContaPage,
});

function ContaPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const fetchOrders = useServerFn(listMyOrders);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => setDisplayName(data?.display_name ?? ""));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    fetchOrders()
      .then((rows) => setOrders(rows as unknown as Order[]))
      .catch(() => setOrders([]));
  }, [user, fetchOrders]);


  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setStatus(null);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, display_name: displayName.trim().slice(0, 60) });
    setStatus(error ? t("account.saveError") : t("account.saved"));
    setSaving(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="min-h-screen text-foreground">
      <header className="border-b border-border/60 backdrop-blur-md bg-background/70">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoAsset.url} alt="Corelevel Cheats" className="h-10 w-auto" />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> {t("account.store")}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-6 py-16">
        <h1 className="font-display text-3xl font-bold mb-8">{t("account.title")}</h1>

        <div className="bg-card border border-border rounded-xl p-8">
          <p className="text-sm text-muted-foreground mb-6">
            {t("account.loggedAs")} <span className="text-foreground">{user?.email}</span>
          </p>

          <form onSubmit={save} className="space-y-4">
            <div>
              <label htmlFor="name" className="text-xs uppercase tracking-wider text-muted-foreground">
                {t("account.displayName")}
              </label>
              <input
                id="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={60}
                className="mt-1 w-full px-4 py-3 bg-background border border-border rounded-md focus:outline-none focus:border-primary/60 transition"
                placeholder={t("account.namePlaceholder")}
              />
            </div>
            {status && <p className="text-sm text-primary">{status}</p>}
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} {t("account.save")}
            </button>
          </form>

          <button
            onClick={signOut}
            className="mt-6 w-full py-3 rounded-md border border-border hover:bg-primary/10 transition font-medium inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> {t("account.signout")}
          </button>
        </div>

        <section className="mt-10">
          <h2 className="font-display text-xl font-bold mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" /> Meus pedidos
          </h2>
          {orders === null ? (
            <p className="text-sm text-muted-foreground">Carregando…</p>
          ) : orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">Você ainda não fez nenhum pedido.</p>
          ) : (
            <ul className="space-y-3">
              {orders.map((o) => {
                const s = STATUS_LABEL[o.status] ?? {
                  label: o.status,
                  className: "text-muted-foreground border-border",
                };
                return (
                  <li
                    key={o.id}
                    className="bg-card border border-border rounded-xl p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-medium">
                        {o.product_name}
                        {o.variant_name ? ` — ${o.variant_name}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(o.created_at).toLocaleDateString("pt-BR")} · {o.quantity}x
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-display font-semibold text-primary">
                        {formatBRL(Number(o.total_amount))}
                      </p>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${s.className}`}>
                        {s.label}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

    </div>
  );
}
