import { Link, useRouterState } from "@tanstack/react-router";
import { useCandidateToken, usePortal } from "@/lib/portal";
import { useSavedApplications } from "@/lib/saved-applications";

export type ShellPage = "approval" | "integration" | "recruitment";

export function SiteHeader({ page }: { page: ShellPage }) {
  const { portalName } = usePortal();
  const token = useCandidateToken();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const savedCount = useSavedApplications().length;
  const search = token ? { c: token } : {};
  const subtitle =
    page === "recruitment"
      ? "Inscrições e processos seletivos"
      : "Área de admissão do candidato";

  const savedActive = pathname === "/minhas-candidaturas";
  const savedNav = (
    <Link
      to="/minhas-candidaturas"
      className={`header-link${savedActive ? " is-active" : ""}`}
      aria-label={
        savedCount > 0
          ? `Minhas candidaturas (${savedCount} ${savedCount === 1 ? "salva" : "salvas"})`
          : "Minhas candidaturas"
      }
      aria-current={savedActive ? "page" : undefined}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
      </svg>
      <span className="header-link-long">Minhas candidaturas</span>
      <span className="header-link-short">Minhas</span>
      {savedCount > 0 ? (
        <span className="header-count" aria-hidden="true">
          {savedCount > 9 ? "9+" : savedCount}
        </span>
      ) : null}
    </Link>
  );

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
            pathname === "/minhas-candidaturas" ? (
              <>
                <span className="header-context">Área do candidato</span>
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
              </>
            ) : pathname === "/avaliacao" && token ? (
              <>
                {savedNav}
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
              </>
            ) : pathname === "/candidatura" ? (
              <>
                {savedNav}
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
              </>
            ) : (
              <>
                <span className="header-context">Processo seletivo</span>
                {savedNav}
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
              {savedNav}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
