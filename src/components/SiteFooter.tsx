import { isSafeHttpUrl } from "@/lib/format";
import { usePortal } from "@/lib/portal";
import type { ShellPage } from "@/components/SiteHeader";

const LINKS = [
  ["privacyUrl", "Privacidade"],
  ["termsUrl", "Termos"],
  ["contactUrl", "Contato"],
] as const;

const NOTES: Record<ShellPage, string> = {
  approval: "Comunicação destinada ao candidato selecionado.",
  integration: "Dados tratados exclusivamente para fins admissionais.",
  recruitment: "Dados tratados exclusivamente para fins de recrutamento e admissão.",
};

export function SiteFooter({ page }: { page: ShellPage }) {
  const { config, portalName } = usePortal();
  const year = new Date().getFullYear();
  const note = NOTES[page];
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
