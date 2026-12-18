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

  return (
    <footer className="site-footer">
      <span>
        © {year} {portalName}. {note}
      </span>
      <nav aria-label="Links institucionais">
        {LINKS.map(([key, label]) => {
          const href = config?.[key];
          return isSafeHttpUrl(href) ? (
            <a key={key} href={href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          ) : (
            <a key={key} aria-disabled="true">
              {label}
            </a>
          );
        })}
      </nav>
    </footer>
  );
}
