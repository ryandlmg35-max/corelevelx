import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { usePortal } from "@/lib/portal";

export function PortalShell({ children }: { children: ReactNode }) {
  const { loading, error, reload } = usePortal();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const page =
    pathname === "/integracao" || pathname.startsWith("/integracao/")
      ? "integration"
      : "approval";

  return (
    <div className={`portal-shell portal-${page}`}>
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <SiteHeader page={page} />
      <main id="conteudo" className="portal-main" tabIndex={-1}>
        {loading ? (
          <p role="status" className="loading-state">
            Carregando o portal…
          </p>
        ) : error ? (
          <section role="alert" className="panel error-state">
            <h1>Não foi possível carregar o portal.</h1>
            <p>{error}</p>
            <button type="button" className="button button-primary" onClick={reload}>
              Tentar novamente
            </button>
          </section>
        ) : (
          children
        )}
      </main>
      <SiteFooter page={page} />
    </div>
  );
}
