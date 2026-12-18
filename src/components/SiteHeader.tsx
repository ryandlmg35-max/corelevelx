import { Link, useRouterState } from "@tanstack/react-router";
import { useCandidateToken, usePortal } from "@/lib/portal";

export type ShellPage = "approval" | "integration" | "recruitment";

export function SiteHeader({ page }: { page: ShellPage }) {
  const { portalName } = usePortal();
  const token = useCandidateToken();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const search = token ? { c: token } : {};
  const subtitle =
    page === "recruitment"
      ? "Inscrições e processos seletivos"
      : "Área de admissão do candidato";

  const brand = (
    <>
      <span className="brand-mark">
        <img src="/logo-rh.jpg" alt="" />
      </span>
      <span className="brand-copy">
        <strong>{portalName}</strong>
        <span>{subtitle}</span>
      </span>
    </>
  );

  return (
    <header className="site-header">
      <div className="header-inner">
        {page === "recruitment" ? (
          <Link to="/inscricao" className="brand" aria-label="Página de inscrição do portal">
            {brand}
          </Link>
        ) : (
          <Link to="/" search={search} className="brand" aria-label="Página inicial do portal">
            {brand}
          </Link>
        )}

        <div className="header-side">
          {page === "integration" ? (
            <>
              <span className="header-context">Integração admissional</span>
              <Link
                to="/"
                search={search}
                className="header-link"
                aria-label="Voltar à área do candidato"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
                <span className="header-link-long">Voltar à área do candidato</span>
                <span className="header-link-short">Voltar</span>
              </Link>
            </>
          ) : page === "recruitment" ? (
            pathname === "/avaliacao" && token ? (
              <Link
                to="/candidatura"
                search={{ c: token }}
                className="header-link"
                aria-label="Acompanhar candidatura"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
                <span className="header-link-long">Acompanhar candidatura</span>
                <span className="header-link-short">Acompanhar</span>
              </Link>
            ) : pathname === "/candidatura" ? (
              <Link to="/inscricao" className="header-link" aria-label="Fazer nova inscrição">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span className="header-link-long">Nova inscrição</span>
                <span className="header-link-short">Inscrever-se</span>
              </Link>
            ) : (
              <>
                <span className="header-context">Processo seletivo</span>
                <Link
                  to="/candidatura"
                  search={search}
                  className="header-link"
                  aria-label="Acompanhar candidatura"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                  <span className="header-link-long">Acompanhar candidatura</span>
                  <span className="header-link-short">Acompanhar</span>
                </Link>
              </>
            )
          ) : (
            <>
              <Link
                to="/inscricao"
                className="header-link"
                aria-label="Ir para a página de inscrição"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span className="header-link-long">Página de inscrição</span>
                <span className="header-link-short">Inscrição</span>
              </Link>
              <span className="header-secure">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M7 10V7a5 5 0 0 1 10 0v3" />
                  <rect x="4" y="10" width="16" height="11" rx="2" />
                  <path d="M12 14v3" />
                </svg>
                <span>Área do candidato</span>
              </span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
