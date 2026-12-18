import type { Candidate } from "@/lib/portal";

export type ApprovalCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  statusTitle: string;
  statusText: string;
  statusBadge: string;
  progress: string;
  summaryStatus: string;
  ctaTitle: string;
};

export function ApprovalHero({
  copy,
  candidate,
  confirmed,
}: {
  copy: ApprovalCopy;
  candidate: Candidate | null;
  confirmed: boolean;
}) {
  return (
    <section className="approval-intro" aria-labelledby="titulo-principal">
      <div className="approval-copy">
        <p className="page-kicker">{copy.eyebrow}</p>
        <h1 id="titulo-principal">{copy.title}</h1>
        <p className="page-lead">
          <strong>Olá, {candidate?.name ?? "candidato(a)"}.</strong> {copy.lead}
        </p>
        <div className="meta-list">
          <div className="meta-item">
            Processo
            <strong>Seletivo</strong>
          </div>
          <div className="meta-item">
            Etapa atual
            <strong>{confirmed ? "Integração admissional" : "Acompanhamento"}</strong>
          </div>
        </div>
      </div>

      <aside
        className={`status-card ${confirmed ? "is-confirmed" : "is-neutral"}`}
        aria-label="Status da candidatura"
      >
        <div className="status-card-top">
          <div className="status-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {confirmed ? (
                <path d="m5 12 4 4L19 6" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="8" />
                  <path d="M12 8v4l2.5 1.5" />
                </>
              )}
            </svg>
          </div>
          <span className={`status-badge${confirmed ? "" : " neutral"}`}>
            {copy.statusBadge}
          </span>
        </div>
        <h2>{copy.statusTitle}</h2>
        <p>{copy.statusText}</p>
        <div className="protocol">
          <span>Protocolo do processo</span>
          <strong id="protocolCode">{candidate?.protocol || "—"}</strong>
        </div>
      </aside>
    </section>
  );
}
