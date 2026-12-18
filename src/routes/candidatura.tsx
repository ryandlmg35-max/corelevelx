import { useCallback, useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { FlowSteps, flowStatesForStatus } from "@/components/FlowSteps";
import { copyToClipboard, readApiMessage } from "@/lib/client";
import { formatBRL, isSafeHttpUrl } from "@/lib/format";
import {
  STATUS_META,
  TOKEN_PATTERN,
  firstName,
  formatBytes,
  formatDateTime,
  type PublicApplication,
  type RecruitmentStatus,
} from "@/lib/recruitment-types";
import {
  useCandidateToken,
  useDocumentTitle,
  usePortal,
} from "@/lib/portal";
import { saveApplicationFromPublic } from "@/lib/saved-applications";

export const Route = createFileRoute("/candidatura")({
  head: () => ({
    meta: [{ title: "Acompanhamento da candidatura | Portal RH" }],
  }),
  component: TrackingPage,
});

const STATUS_COPY: Record<RecruitmentStatus, { headline: string; description: string }> = {
  inscricao_pendente: {
    headline: "Inscrição recebida e em análise",
    description:
      "Registramos sua inscrição. O RH vai analisar seus dados e seu currículo; se aprovada, a etapa de avaliação será liberada nesta página.",
  },
  avaliacao_liberada: {
    headline: "Avaliação liberada",
    description:
      "Seu próximo passo é responder ao questionário da avaliação e enviar os documentos solicitados para esta vaga. As perguntas e os documentos foram definidos conforme a área e a vaga escolhidas.",
  },
  avaliacao_enviada: {
    headline: "Avaliação enviada e em análise",
    description:
      "Recebemos suas respostas e seus documentos. O RH vai analisar a avaliação e o resultado será atualizado nesta página.",
  },
  aprovado: {
    headline: "Candidatura aprovada",
    description:
      "Você foi aprovado(a) no processo seletivo. Siga para a etapa de admissão para conferir os documentos, as orientações e a integração.",
  },
  reprovado: {
    headline: "Processo encerrado nesta etapa",
    description:
      "Agradecemos sua participação no processo seletivo. Seu processo foi encerrado nesta etapa; o histórico abaixo registra as etapas realizadas.",
  },
};

type LoadState = {
  application: PublicApplication | null;
  loading: boolean;
  error: string;
};

function stepCaption(states: ReturnType<typeof flowStatesForStatus>): string {
  const index = states.findIndex((state) => state === "current" || state === "blocked");
  return `Etapa ${Math.max(1, index + 1)} de 4`;
}

function TrackingPage() {
  useDocumentTitle("Acompanhamento da candidatura");
  const { config } = usePortal();
  const rawToken = useCandidateToken();
  const token = rawToken.trim();
  const valid = TOKEN_PATTERN.test(token);
  const [state, setState] = useState<LoadState>({
    application: null,
    loading: Boolean(token) && valid,
    error: "",
  });
  const [copyMessage, setCopyMessage] = useState("");

  const load = useCallback(async () => {
    if (!valid) return;
    setState((previous) => ({ ...previous, loading: true, error: "" }));
    try {
      const response = await fetch(`/api/applications/${token}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as {
        application?: PublicApplication;
      } | null;
      if (!response.ok) {
        throw new Error(
          readApiMessage(payload, "Não foi possível consultar a candidatura agora. Tente novamente."),
        );
      }
      if (!payload?.application || typeof payload.application !== "object") {
        throw new Error("Não foi possível consultar a candidatura agora. Tente novamente.");
      }
      saveApplicationFromPublic(payload.application);
      setState({ application: payload.application, loading: false, error: "" });
    } catch (cause) {
      setState((previous) => ({
        application: previous.application,
        loading: false,
        error:
          cause instanceof Error
            ? cause.message
            : "Não foi possível consultar a candidatura agora. Tente novamente.",
      }));
    }
  }, [token, valid]);

  useEffect(() => {
    if (!token) {
      setState({ application: null, loading: false, error: "" });
      return;
    }
    if (!TOKEN_PATTERN.test(token)) {
      setState({
        application: null,
        loading: false,
        error: "Link de acompanhamento inválido. Confira o endereço com o RH.",
      });
      return;
    }
    void load();
  }, [token, load]);

  if (!token) {
    return (
      <section className="panel state-panel" aria-labelledby="tracking-start-title">
        <p className="page-kicker">Acompanhamento</p>
        <h1 id="tracking-start-title">Acompanhe sua candidatura</h1>
        <p className="state-lead">
          O acompanhamento é feito por um <strong>link individual</strong>, gerado no momento da
          inscrição. Ele contém um código único de acesso e permite consultar o status, enviar a
          avaliação e seguir para a admissão. Ao se inscrever ou abrir o link neste navegador, a
          candidatura também fica salva em <strong>Minhas candidaturas</strong>.
        </p>
        <ul className="state-list">
          <li>O link aparece na confirmação da inscrição e também pode ser enviado pelo RH.</li>
          <li>
            Neste navegador, você pode voltar pelo menu <strong>Minhas candidaturas</strong> sem
            precisar guardar o link.
          </li>
          <li>Guarde-o com cuidado: ele é pessoal e dá acesso aos seus dados.</li>
          <li>Se você ainda não se inscreveu, comece pela página de inscrição.</li>
        </ul>
        <div className="state-actions">
          <Link to="/inscricao" className="button button-primary">
            Fazer inscrição
          </Link>
          <Link to="/minhas-candidaturas" className="button button-secondary">
            Minhas candidaturas
          </Link>
        </div>
        <p className="form-note">
          Por segurança, não é possível consultar a candidatura apenas com nome, CPF ou e-mail.
        </p>
      </section>
    );
  }

  if (!valid) {
    return (
      <section className="panel state-panel" aria-labelledby="tracking-invalid-title">
        <p className="page-kicker">Acompanhamento</p>
        <h1 id="tracking-invalid-title">Link de acompanhamento inválido</h1>
        <p className="state-lead">
          O endereço acessado não contém um código de candidatura válido. Confira o link completo
          que você recebeu na confirmação da inscrição ou fale com o RH.
        </p>
        <div className="state-actions">
          <Link to="/inscricao" className="button button-primary">
            Ir para a inscrição
          </Link>
          <Link to="/minhas-candidaturas" className="button button-secondary">
            Ver minhas candidaturas salvas
          </Link>
        </div>
      </section>
    );
  }

  if (!state.application) {
    if (state.loading) {
      return (
        <p className="loading-state" role="status">
          Consultando candidatura…
        </p>
      );
    }
    return (
      <section className="panel state-panel" aria-labelledby="tracking-error-title" role="alert">
        <p className="page-kicker">Acompanhamento</p>
        <h1 id="tracking-error-title">Não foi possível carregar a candidatura</h1>
        <p className="state-lead">{state.error || "Tente novamente em alguns instantes."}</p>
        <div className="state-actions">
          <button
            type="button"
            className="button button-primary"
            onClick={() => void load()}
            disabled={state.loading}
          >
            Tentar novamente
          </button>
          <Link to="/inscricao" className="button button-secondary">
            Voltar à inscrição
          </Link>
        </div>
      </section>
    );
  }

  const application = state.application;
  const status = application.status;
  const meta = STATUS_META[status];
  const copy = STATUS_COPY[status];
  const flowStates = flowStatesForStatus(status, application.assessment.submitted);
  const contactUrl = isSafeHttpUrl(config?.contactUrl) ? config.contactUrl : null;
  const history = application.history;

  async function copyTrackingLink() {
    const ok = await copyToClipboard(window.location.href);
    setCopyMessage(
      ok
        ? "Link copiado para a área de transferência."
        : "Não foi possível copiar automaticamente. Copie o endereço da barra do navegador.",
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-copy">
          <p className="page-kicker">Acompanhamento da candidatura</p>
          <h1>Olá, {firstName(application.candidate.fullName)}</h1>
          <p className="page-lead">
            Acompanhe abaixo cada etapa do seu processo seletivo. Esta página é atualizada pelo RH
            conforme a análise avança.
          </p>
        </div>
        <div className="candidate-chip">
          <span>Candidato(a)</span>
          <strong>{application.candidate.fullName}</strong>
          <small>Protocolo {application.protocol}</small>
        </div>
      </header>

      {state.error ? (
        <p className="notice error" role="alert">
          {state.error}
        </p>
      ) : null}

      <section className="panel progress-card" aria-label="Etapas do processo seletivo">
        <div className="progress-header">
          <div>
            <h2>Etapas do processo</h2>
            <p>{meta.description}</p>
          </div>
          <span className="progress-caption">{stepCaption(flowStates)}</span>
        </div>
        <FlowSteps states={flowStates} />
      </section>

      <section
        className={`panel status-banner tone-${meta.tone}`}
        aria-labelledby="status-atual-title"
      >
        <div className="status-banner-top">
          <span className={`status-pill tone-${meta.tone}`}>{meta.label}</span>
          <span className="status-updated">
            Atualizado em {formatDateTime(application.updatedAt)}
          </span>
        </div>
        <h2 id="status-atual-title">{copy.headline}</h2>
        <p className="status-banner-lead">{copy.description}</p>

        {status === "reprovado" && application.reviewNote ? (
          <div className="review-note">
            <strong>Observação do RH:</strong>
            <p>{application.reviewNote}</p>
          </div>
        ) : null}

        <div className="status-actions">
          {status === "avaliacao_liberada" ? (
            <Link
              to="/avaliacao"
              search={{ c: token }}
              className="button button-primary"
            >
              Iniciar avaliação
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          ) : null}

          {status === "avaliacao_enviada" ? (
            <Link
              to="/avaliacao"
              search={{ c: token }}
              className="button button-secondary"
            >
              Revisar respostas enviadas
            </Link>
          ) : null}

          {status === "aprovado" ? (
            <>
              <Link to="/" search={{ c: token }} className="button button-primary">
                Continuar para admissão
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <Link
                to="/integracao"
                search={{ c: token }}
                className="button button-secondary"
              >
                Ver integração admissional
              </Link>
            </>
          ) : null}

          <button
            type="button"
            className="button button-ghost"
            onClick={() => void load()}
            disabled={state.loading}
          >
            {state.loading ? "Atualizando…" : "Atualizar status"}
          </button>
        </div>

        {status === "avaliacao_liberada" ? (
          <p className="form-note">
            As respostas são enviadas uma única vez. Confira com atenção antes de concluir o envio;
            se precisar de ajustes depois, fale com o RH.
          </p>
        ) : null}
      </section>

      <div className="tracking-grid">
        <div className="tracking-main">
          <section className="panel tracking-panel" aria-labelledby="resumo-inscricao-title">
            <div className="panel-header">
              <p className="panel-kicker">Inscrição</p>
              <h2 id="resumo-inscricao-title">Resumo da inscrição</h2>
              <p>Dados registrados no momento da sua inscrição.</p>
            </div>
            <div className="data-grid">
              <div className="data-item">
                <span>Vaga</span>
                <strong>{application.interest.jobTitle}</strong>
              </div>
              <div className="data-item">
                <span>Área</span>
                <strong>{application.interest.areaName}</strong>
              </div>
              <div className="data-item">
                <span>Cidade de atuação</span>
                <strong>{application.interest.cityLabel}</strong>
              </div>
              <div className="data-item">
                <span>Modalidade</span>
                <strong>{application.interest.modality}</strong>
              </div>
              <div className="data-item">
                <span>Disponibilidade de horário</span>
                <strong>{application.interest.scheduleLabel}</strong>
              </div>
              <div className="data-item">
                <span>Faixa salarial informativa</span>
                <strong>
                  {formatBRL(application.interest.salaryMin)} a{" "}
                  {formatBRL(application.interest.salaryMax)}
                </strong>
              </div>
              <div className="data-item">
                <span>Currículo</span>
                <strong>
                  {application.curriculum
                    ? `${application.curriculum.originalName} (${formatBytes(application.curriculum.size)})`
                    : "Não informado"}
                </strong>
              </div>
              <div className="data-item">
                <span>Inscrição enviada em</span>
                <strong>{formatDateTime(application.createdAt)}</strong>
              </div>
            </div>
            {application.summary ? (
              <div className="summary-text">
                <span>Resumo profissional</span>
                <p>{application.summary}</p>
              </div>
            ) : null}
            <p className="summary-note">
              A faixa salarial é informativa e está sujeita às condições previstas na proposta
              oficial de contratação.
            </p>
          </section>

          {application.assessment.documents.length > 0 ? (
            <section className="panel tracking-panel" aria-labelledby="docs-avaliacao-title">
              <div className="panel-header">
                <p className="panel-kicker">Avaliação</p>
                <h2 id="docs-avaliacao-title">Documentos enviados na avaliação</h2>
                <p>
                  Arquivos recebidos pelo RH na etapa de avaliação
                  {application.assessment.submittedAt
                    ? ` em ${formatDateTime(application.assessment.submittedAt)}`
                    : ""}
                  .
                </p>
              </div>
              <ul className="file-list">
                {application.assessment.documents.map((document) => (
                  <li key={document.id} className="file-row static">
                    <div>
                      <strong>{document.label}</strong>
                      <span>
                        {document.originalName} · {formatBytes(document.size)}
                      </span>
                    </div>
                    <span className="file-tag">Recebido</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="panel tracking-panel" aria-labelledby="historico-title">
            <div className="panel-header">
              <p className="panel-kicker">Histórico</p>
              <h2 id="historico-title">Histórico do processo</h2>
              <p>Registro cronológico das atualizações feitas pelo RH.</p>
            </div>
            <ol className="timeline">
              {history.map((entry, index) => {
                const entryMeta = STATUS_META[entry.status];
                return (
                  <li key={`${entry.at}-${entry.status}-${index}`} className="timeline-item">
                    <span className={`timeline-dot tone-${entryMeta.tone}`} aria-hidden="true" />
                    <div>
                      <strong>{entryMeta.label}</strong>
                      <span>{formatDateTime(entry.at)}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <aside className="side-stack" aria-label="Orientações e acesso">
          <section className="panel side-card">
            <div className="card-heading">
              <span className="card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M10 13a5 5 0 0 0 7.07 0l2-2a5 5 0 0 0-7.07-7.07l-1.1 1.1" />
                  <path d="M14 11a5 5 0 0 0-7.07 0l-2 2a5 5 0 0 0 7.07 7.07l1.1-1.1" />
                </svg>
              </span>
              <h2>Seu link de acesso</h2>
            </div>
            <p>
              Guarde este endereço para voltar ao acompanhamento. O link é pessoal e dá acesso aos
              seus dados; não o compartilhe.
            </p>
            <button
              type="button"
              className="button button-secondary side-button"
              onClick={() => void copyTrackingLink()}
            >
              Copiar link de acompanhamento
            </button>
            <p className="side-status" role="status" aria-live="polite">
              {copyMessage}
            </p>
          </section>

          <section className="panel side-card help-card">
            <div className="card-heading">
              <span className="card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9.8 9.2a2.4 2.4 0 0 1 4.6.9c0 1.7-2.4 2-2.4 3.4M12 17.2h.01" />
                </svg>
              </span>
              <h2>Orientações e dúvidas</h2>
            </div>
            <p>
              Em caso de dúvida sobre a etapa atual, prazos ou documentos, fale com o RH pelo canal
              oficial em que você recebeu o contato.
            </p>
            {contactUrl ? (
              <a
                href={contactUrl}
                className="text-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                Entrar em contato
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </a>
            ) : null}
          </section>
        </aside>
      </div>
    </>
  );
}
