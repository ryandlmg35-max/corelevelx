import { Link, createFileRoute } from "@tanstack/react-router";
import { ApprovalDialog } from "@/components/ApprovalDialog";
import { ApprovalHero, type ApprovalCopy } from "@/components/ApprovalHero";
import { BenefitsSection } from "@/components/BenefitsSection";
import { OpportunitySummary } from "@/components/OpportunitySummary";
import { ProcessSteps } from "@/components/ProcessSteps";
import { STATUS_LABELS } from "@/lib/format";
import {
  useCandidate,
  useCandidateToken,
  useDocumentTitle,
  usePortal,
} from "@/lib/portal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [{ title: "Área do candidato | Portal RH" }],
  }),
  component: ApprovalPage,
});

const CONFIRMED_COPY: ApprovalCopy = {
  eyebrow: "Processo seletivo concluído",
  title: "Aprovação confirmada.",
  lead: "Sua participação foi avaliada e você foi selecionado(a) para seguir para a etapa admissional. Estamos felizes em receber você em nosso time.",
  statusTitle: "Candidatura aprovada",
  statusText:
    "Você está na etapa final. Revise as informações abaixo e prossiga para o preenchimento dos dados de integração.",
  progress: "Acompanhe as etapas concluídas e o próximo passo da sua admissão.",
  summaryStatus: "Aprovado(a) — etapa admissional",
  ctaTitle: "Tudo pronto para a etapa admissional",
};

const PENDING_LEAD: Record<string, string> = {
  pending:
    "Sua candidatura está em análise. Acompanhe as informações e aguarde o contato do RH sobre as próximas etapas.",
  closed: "Consulte o RH para informações sobre o encerramento do seu processo.",
};

function ApprovalPage() {
  useDocumentTitle("Área do candidato");
  const { config } = usePortal();
  const token = useCandidateToken();
  const { candidate, loading, error, preview } = useCandidate(token);
  const confirmed = preview || candidate?.status === "approved";
  const search = token ? { c: token } : {};

  const status = candidate?.status ?? "";
  const statusLabel = status ? STATUS_LABELS[status] : undefined;
  const copy: ApprovalCopy = confirmed
    ? CONFIRMED_COPY
    : {
        eyebrow: "Área de acompanhamento",
        title: status === "closed" ? "Processo encerrado." : "Acompanhe sua candidatura.",
        lead:
          PENDING_LEAD[status] ??
          "Utilize o link individual enviado pelo RH para consultar seu status. As informações gerais da oportunidade estão abaixo.",
        statusTitle: statusLabel ?? "Consulte seu link individual",
        statusText: "O status é informado pelo RH e pode ser acompanhado nesta página.",
        progress: "Acompanhe as etapas e as orientações do RH.",
        summaryStatus: statusLabel ?? "Consulte o RH",
        ctaTitle: "Orientações de integração",
      };

  const jobTitle = candidate?.job_title || config?.jobTitle || "";

  return (
    <>
      {loading ? (
        <p className="portal-feedback" role="status">
          Consultando candidatura…
        </p>
      ) : null}
      {error ? (
        <p className="portal-feedback error" role="alert">
          {error}
        </p>
      ) : null}

      <ApprovalHero copy={copy} candidate={candidate} confirmed={confirmed} />

      <section className="section progress-card" aria-labelledby="andamento-title">
        <div className="progress-header">
          <div>
            <h2 id="andamento-title">Andamento do processo</h2>
            <p>{copy.progress}</p>
          </div>
        </div>
        <ProcessSteps status={candidate?.status ?? null} preview={preview} />
      </section>

      <OpportunitySummary jobTitle={jobTitle} status={copy.summaryStatus} />

      <BenefitsSection />

      <section className="cta-card" aria-labelledby="cta-title">
        <div>
          <h2 id="cta-title">{copy.ctaTitle}</h2>
          <p>
            Na próxima página você poderá conferir os documentos necessários e a reunião prevista
            para a integração.
          </p>
        </div>
        <Link id="continueButton" className="primary-button" to="/integracao" search={search}>
          Prosseguir para integração
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </section>

      <ApprovalDialog />
    </>
  );
}
