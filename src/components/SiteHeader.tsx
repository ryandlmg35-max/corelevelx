import { Link } from "@tanstack/react-router";
import { useCandidateToken, usePortal } from "@/lib/portal";

export function SiteHeader({ page }: { page: "approval" | "integration" }) {
  const { portalName } = usePortal();
  const token = useCandidateToken();
  const search = token ? { c: token } : {};

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" search={search} className="brand" aria-label="Página inicial do portal">
          <span className="brand-mark">
            <img src="/logo-rh.jpg" alt="" />
          </span>
          <span className="brand-copy">
            <strong>{portalName}</strong>
            <span>Área de admissão do candidato</span>
          </span>
        </Link>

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
          ) : (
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
          )}
        </div>
      </div>
    </header>
  );
}
