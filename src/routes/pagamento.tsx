import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import logoAsset from "../assets/corelevel-logo.webp.asset.json";

type Search = { status?: string; order?: string };

export const Route = createFileRoute("/pagamento")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    status: typeof search["status"] === "string" ? search["status"] : undefined,
    order: typeof search["order"] === "string" ? search["order"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Status do pagamento | Corelevel Cheats" },
      { name: "description", content: "Confirmação do seu pagamento Corelevel via Mercado Pago." },
      { property: "og:title", content: "Status do pagamento | Corelevel Cheats" },
      { property: "og:description", content: "Confirmação do seu pagamento Corelevel via Mercado Pago." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PagamentoPage,
});

function PagamentoPage() {
  const { status, order } = Route.useSearch();

  const config =
    status === "success"
      ? {
          Icon: CheckCircle2,
          color: "text-green-400",
          title: "Pagamento aprovado!",
          text: "Recebemos seu pagamento. Seu pedido já está registrado na sua conta.",
        }
      : status === "pending"
        ? {
            Icon: Clock,
            color: "text-yellow-400",
            title: "Pagamento pendente",
            text: "Estamos aguardando a confirmação (PIX ou boleto podem levar alguns minutos).",
          }
        : {
            Icon: XCircle,
            color: "text-red-400",
            title: "Pagamento não concluído",
            text: "O pagamento foi recusado ou cancelado. Você pode tentar novamente.",
          };

  const { Icon } = config;

  return (
    <div className="min-h-screen text-foreground">
      <header className="border-b border-border/60 backdrop-blur-md bg-background/70">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <Link to="/">
            <img src={logoAsset.url} alt="Corelevel Cheats" className="h-10 w-auto" />
          </Link>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-6 py-20 text-center">
        <Icon className={`w-16 h-16 mx-auto mb-6 ${config.color}`} />
        <h1 className="font-display text-3xl font-bold mb-3">{config.title}</h1>
        <p className="text-muted-foreground mb-8">{config.text}</p>
        {order && (
          <p className="text-xs text-muted-foreground mb-8">
            Pedido <span className="text-foreground font-mono">{order.slice(0, 8)}</span>
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/conta"
            className="px-6 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition font-medium"
          >
            Ver meus pedidos
          </Link>
          <Link
            to="/"
            className="px-6 py-3 rounded-lg border border-border hover:bg-primary/10 transition font-medium"
          >
            Voltar à loja
          </Link>
        </div>
      </main>
    </div>
  );
}
