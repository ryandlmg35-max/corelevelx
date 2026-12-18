import { Link, createFileRoute, redirect } from "@tanstack/react-router";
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
  beforeLoad: ({ location }) => {
    const search = (location.search ?? {}) as Record<string, unknown>;
    const token = typeof search.c === "string" ? search.c.trim() : "";
    // A página inicial do portal é a inscrição. A área de admissão só é aberta
    // quando o candidato chega pelo link individual com o token (?c=...).
    if (!token) {
      throw redirect({ to: "/inscricao" });
    }
  },
  head: () => ({
    meta: [{ title: "Área do candidato | Portal RH" }],
  }),
  component: ApprovalPage,
});

const CONFIRMED_COPY: ApprovalCopy = {
  eyebrow: "Processo seletivo · Etapa admissional",
  title: "Acompanhamento da candidatura",
  lead: "Seu processo seletivo foi concluído e a próxima etapa é a integração admissional. Confira abaixo o resumo e as orientações para continuar.",
  statusTitle: "Candidatura aprovada",
  statusText:
    "Seu processo avançou para a etapa de integração e admissão. Siga as orientações abaixo.",
  statusBadge: "Aprovado",
  progress: "Acompanhe as etapas do processo seletivo.",
  summaryStatus: "Aprovado(a)",
  ctaTitle: "Próximo passo: integração admissional",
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
        eyebrow: "Área do candidato",
        title:
          status === "closed" ? "Processo encerrado" : "Acompanhamento da candidatura",
        lead:
          PENDING_LEAD[status] ??
          "Utilize o link individual enviado pelo RH para consultar seu status. As informações gerais da oportunidade estão abaixo.",
        statusTitle: statusLabel ?? "Consulte seu link individual",
        statusText: "O status é informado pelo RH e pode ser acompanhado nesta página.",
        statusBadge:
          status === "closed" ? "Encerrado" : status === "pending" ? "Em análise" : "Acompanhamento",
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

      <section className="panel progress-card" aria-labelledby="andamento-title">
        <div className="progress-header">
          <div>
            <h2 id="andamento-title">Etapas do processo</h2>
            <p>{copy.progress}</p>
          </div>
          <span className="progress-caption">Etapa 4 de 4</span>
        </div>
        <ProcessSteps status={candidate?.status ?? null} preview={preview} />
      </section>

      <OpportunitySummary jobTitle={jobTitle} status={copy.summaryStatus} />

      <BenefitsSection />

      <section className="cta-card" aria-labelledby="cta-title">
        <div>
          <h2 id="cta-title">{copy.ctaTitle}</h2>
          <p>
            Na próxima página estão os documentos necessários, o endereço para cadastro e as
            orientações da etapa admissional.
          </p>
        </div>
        <Link
          id="continueButton"
          className="button button-light"
          to="/integracao"
          search={search}
        >
          Continuar para integração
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
    </>
  );
}
