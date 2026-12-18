import { isSafeHttpUrl } from "@/lib/format";
import { usePortal } from "@/lib/portal";

const LINKS = [
  ["privacyUrl", "Privacidade"],
  ["termsUrl", "Termos"],
  ["contactUrl", "Contato"],
] as const;

export function SiteFooter({ page }: { page: "approval" | "integration" }) {
  const { config, portalName } = usePortal();
  const year = new Date().getFullYear();
  const note =
    page === "integration"
      ? "Dados tratados exclusivamente para fins admissionais."
      : "Comunicação destinada ao candidato selecionado.";
  const availableLinks = LINKS.filter(([key]) => isSafeHttpUrl(config?.[key]));

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <strong>{portalName}</strong>
          <p>
            © {year} {portalName}. {note}
          </p>
        </div>
        <div className="footer-meta">
          {availableLinks.length > 0 ? (
            <nav className="footer-nav" aria-label="Links institucionais">
              {availableLinks.map(([key, label]) => {
                const href = config?.[key];
                return isSafeHttpUrl(href) ? (
                  <a key={key} href={href} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                ) : null;
              })}
            </nav>
          ) : null}
          <span>Área do candidato · Uso restrito ao processo seletivo</span>
        </div>
      </div>
    </footer>
  );
}
