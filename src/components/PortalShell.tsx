import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { usePortal } from "@/lib/portal";

export function PortalShell({ children }: { children: ReactNode }) {
  const { loading, error, reload } = usePortal();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const page = pathname === "/integracao" || pathname.startsWith("/integracao/")
    ? "integration"
    : "approval";

  return (
    <div className={`portal-${page}`}>
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <SiteHeader page={page} />
      <main id="conteudo" tabIndex={-1}>
        {loading ? (
          <p role="status" className="py-16 text-center text-ink-600">
            Carregando o portal…
          </p>
        ) : error ? (
          <section role="alert" className="portal-feedback error mx-auto max-w-xl p-8">
            <h1 className="text-2xl font-semibold">Não foi possível carregar o portal.</h1>
            <p className="mt-3 text-ink-600">{error}</p>
            <button
              type="button"
              className="mt-6 rounded-xl bg-brand-800 px-5 py-3 font-bold text-white"
              onClick={reload}
            >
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
