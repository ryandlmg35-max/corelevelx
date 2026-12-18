import type { Candidate } from "@/lib/portal";

export type ApprovalCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  statusTitle: string;
  statusText: string;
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
    <section className="hero" aria-labelledby="titulo-principal">
      <div className="hero-content">
        <p className="eyebrow">
          <span className="eyebrow-dot"></span> {copy.eyebrow}
        </p>
        <h1 id="titulo-principal">{copy.title}</h1>
        <p className="hero-lead">
          <strong>Olá, {candidate?.name ?? "candidato(a)"}.</strong> {copy.lead}
        </p>
      </div>

      <aside className="status-panel" aria-label="Status da candidatura">
        <div>
          <div
            className="status-icon grid size-[58px] place-items-center rounded-[18px] bg-[#dff8e9] text-success-700"
            aria-hidden="true"
          >
            <svg
              className="size-[30px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              {confirmed ? (
                <path d="m5 12 4 4L19 6" />
              ) : (
                <circle cx="12" cy="12" r="8" />
              )}
            </svg>
          </div>
          <h2>{copy.statusTitle}</h2>
          <p>{copy.statusText}</p>
        </div>
        <div className="protocol">
          Protocolo do processo
          <strong id="protocolCode">{candidate?.protocol || "RH-2026-223524"}</strong>
        </div>
      </aside>
    </section>
  );
}
