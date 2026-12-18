import { createFileRoute } from "@tanstack/react-router";
import { AddressForm } from "@/components/AddressForm";
import { IntegrationAside } from "@/components/IntegrationAside";
import { ProcessSteps } from "@/components/ProcessSteps";
import {
  useCandidate,
  useCandidateToken,
  useDocumentTitle,
} from "@/lib/portal";

export const Route = createFileRoute("/integracao")({
  head: () => ({
    meta: [{ title: "Integração admissional | Portal RH" }],
  }),
  component: IntegrationPage,
});

const DOCUMENTS = [
  "Documento de identidade",
  "CPF",
  "Carteira de Trabalho Digital",
  "Comprovante de residência",
];

function IntegrationPage() {
  useDocumentTitle("Integração admissional");
  const token = useCandidateToken();
  const { candidate, loading, error, preview } = useCandidate(token);

  return (
    <>
      <section className="page-header" aria-labelledby="page-title">
        <div className="page-header-copy">
          <p className="page-kicker">Etapa 4 de 4 · Admissão</p>
          <h1 id="page-title">Integração admissional</h1>
          <p className="page-lead">
            Revise as orientações e prepare os documentos listados abaixo. O RH utilizará os
            canais oficiais para confirmar o agendamento e as próximas etapas.
          </p>
        </div>
        <div className="candidate-chip">
          <span>Candidato(a)</span>
          <strong>{candidate?.name || "Acesso pelo link individual"}</strong>
          {candidate?.protocol ? <small>Protocolo {candidate.protocol}</small> : null}
        </div>
      </section>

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

      <section className="panel progress-card" aria-label="Andamento do processo">
        <div className="progress-header">
          <div>
            <h2>Etapas do processo</h2>
            <p>Acompanhe o andamento até a etapa final de admissão.</p>
          </div>
          <span className="progress-caption">Etapa 4 de 4</span>
        </div>
        <ProcessSteps
          variant="integration"
          status={candidate?.status ?? null}
          preview={preview}
        />
      </section>

      <div className="layout">
        <section className="panel form-panel" aria-labelledby="docs-title">
          <div className="panel-header">
            <p className="panel-kicker">Documentação</p>
            <h2 id="docs-title">Documentos necessários</h2>
            <p>Separe estes documentos para a etapa de integração e admissão.</p>
          </div>
          <div className="docs-main">
            <ul className="documents">
              {DOCUMENTS.map((document) => (
                <li key={document}>
                  <span className="doc-check" aria-hidden="true">
                    ✓
                  </span>
                  {document}
                </li>
              ))}
            </ul>
          </div>
          <AddressForm token={token} />
        </section>

        <IntegrationAside />
      </div>
    </>
  );
}
