import { useCallback, useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { AssessmentForm } from "@/components/AssessmentForm";
import { FlowSteps, flowStatesForStatus } from "@/components/FlowSteps";
import { readApiMessage } from "@/lib/client";
import {
  STATUS_META,
  TOKEN_PATTERN,
  formatBytes,
  formatDateTime,
  type PublicApplication,
} from "@/lib/recruitment-types";
import {
  useCandidateToken,
  useDocumentTitle,
  usePortal,
} from "@/lib/portal";
import { saveApplicationFromPublic } from "@/lib/saved-applications";

export const Route = createFileRoute("/avaliacao")({
  head: () => ({
    meta: [{ title: "Avaliação da candidatura | Portal RH" }],
  }),
  component: AssessmentPage,
});

type LoadState = {
  application: PublicApplication | null;
  loading: boolean;
  error: string;
};

function stepCaption(states: ReturnType<typeof flowStatesForStatus>): string {
  const index = states.findIndex((state) => state === "current" || state === "blocked");
  return `Etapa ${Math.max(1, index + 1)} de 4`;
}

function AssessmentPage() {
  useDocumentTitle("Avaliação");
  const { portalName } = usePortal();
  const raw = useCandidateToken();
  const token = raw.trim();
  const valid = TOKEN_PATTERN.test(token);

  const [state, setState] = useState<LoadState>({
    application: null,
    loading: Boolean(token) && valid,
    error: "",
  });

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
          readApiMessage(payload, "Não foi possível carregar a avaliação agora. Tente novamente."),
        );
      }
      if (!payload?.application || typeof payload.application !== "object") {
        throw new Error("Não foi possível carregar a avaliação agora. Tente novamente.");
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
            : "Não foi possível carregar a avaliação agora. Tente novamente.",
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
        error: "Link de avaliação inválido. Confira o endereço com o RH.",
      });
      return;
    }
    void load();
  }, [token, load]);

  if (!token || !valid) {
    return (
      <section className="panel state-panel" aria-labelledby="assessment-invalid-title">
        <p className="page-kicker">Etapa 2 de 4 · Avaliação</p>
        <h1 id="assessment-invalid-title">
          {token ? "Link de avaliação inválido" : "Acesse a avaliação pelo seu link"}
        </h1>
        <p className="state-lead">
          {token
            ? "O endereço acessado não contém um código de candidatura válido. Confira o link completo que você recebeu ou fale com o RH."
            : "A avaliação é acessada pelo link individual da sua candidatura, gerado na inscrição. Se você já se inscreveu, abra o link de acompanhamento; se ainda não se inscreveu, comece pela inscrição."}
        </p>
        <div className="state-actions">
          <Link to="/candidatura" className="button button-primary">
            Ir para o acompanhamento
          </Link>
          <Link to="/minhas-candidaturas" className="button button-secondary">
            Minhas candidaturas
          </Link>
          <Link to="/inscricao" className="button button-ghost">
            Fazer inscrição
          </Link>
        </div>
      </section>
    );
  }

  if (!state.application) {
    if (state.loading) {
      return (
        <p className="loading-state" role="status">
          Carregando avaliação…
        </p>
      );
    }
    return (
      <section className="panel state-panel" role="alert" aria-labelledby="assessment-error-title">
        <p className="page-kicker">Etapa 2 de 4 · Avaliação</p>
        <h1 id="assessment-error-title">Não foi possível carregar a avaliação</h1>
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
          <Link to="/candidatura" search={{ c: token }} className="button button-secondary">
            Acompanhar candidatura
          </Link>
        </div>
      </section>
    );
  }

  const application = state.application;
  const status = application.status;
  const submitted = status === "avaliacao_enviada" || status === "aprovado";
  const meta = STATUS_META[status];
  const flowStates =
    status === "avaliacao_liberada"
      ? (["done", "current", "upcoming", "upcoming"] as const)
      : flowStatesForStatus(status, application.assessment.submitted);

  const pageTitle =
    status === "avaliacao_liberada"
      ? "Avaliação da candidatura"
      : submitted
        ? "Avaliação enviada"
        : status === "inscricao_pendente"
          ? "Avaliação ainda não liberada"
          : "Processo encerrado nesta etapa";

  const pageLead =
    status === "avaliacao_liberada"
      ? `Responda ao questionário e envie os documentos solicitados para a vaga ${application.interest.jobTitle}.`
      : submitted
        ? `Estas são as respostas e os documentos registrados na avaliação da vaga ${application.interest.jobTitle}.`
        : status === "inscricao_pendente"
          ? "Sua inscrição ainda está em análise pelo RH. A avaliação será liberada nesta página assim que a inscrição for aprovada."
          : "Esta candidatura não está mais na etapa de avaliação. Consulte a página de acompanhamento para ver o histórico completo.";

  return (
    <>
      <header className="page-header">
        <div className="page-header-copy">
          <p className="page-kicker">
            {status === "avaliacao_liberada"
              ? "Etapa 2 de 4 · Avaliação"
              : submitted
                ? "Avaliação registrada"
                : "Acompanhamento do processo"}
          </p>
          <h1>{pageTitle}</h1>
          <p className="page-lead">{pageLead}</p>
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
          <span className="progress-caption">{stepCaption([...flowStates])}</span>
        </div>
        <FlowSteps states={[...flowStates]} />
      </section>

      {status === "avaliacao_liberada" ? (
        <AssessmentForm
          application={application}
          token={token}
          onSubmitted={(updated) => {
            setState({ application: updated, loading: false, error: "" });
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : null}

      {submitted ? (
        <SubmittedAssessment application={application} token={token} onRefresh={() => void load()} />
      ) : null}

      {status === "inscricao_pendente" ? (
        <section className="panel state-panel compact" aria-labelledby="assessment-locked-title">
          <p className="page-kicker">Aguardando liberação</p>
          <h2 id="assessment-locked-title">A avaliação ainda não está disponível</h2>
          <p className="state-lead">
            O RH precisa analisar sua inscrição e o seu currículo antes de liberar o questionário.
            Você não precisa fazer nada agora: acompanhe o status pela página de acompanhamento.
          </p>
          <div className="state-actions">
            <Link to="/candidatura" search={{ c: token }} className="button button-primary">
              Acompanhar candidatura
            </Link>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => void load()}
              disabled={state.loading}
            >
              {state.loading ? "Atualizando…" : "Atualizar status"}
            </button>
          </div>
        </section>
      ) : null}

      {status === "reprovado" ? (
        <section className="panel state-panel compact" aria-labelledby="assessment-closed-title">
          <p className="page-kicker">Processo encerrado</p>
          <h2 id="assessment-closed-title">Não há avaliação disponível para esta candidatura</h2>
          <p className="state-lead">
            Agradecemos sua participação no processo seletivo. Seu processo foi encerrado nesta
            etapa; o histórico completo está na página de acompanhamento.
          </p>
          {application.reviewNote ? (
            <div className="review-note">
              <strong>Observação do RH:</strong>
              <p>{application.reviewNote}</p>
            </div>
          ) : null}
          <div className="state-actions">
            <Link to="/candidatura" search={{ c: token }} className="button button-primary">
              Ver acompanhamento
            </Link>
          </div>
        </section>
      ) : null}

      <p className="form-note form-note-footer">
        {portalName} · Em caso de dúvida sobre a avaliação, fale com o RH pelo canal oficial em que
        recebeu o contato.
      </p>
    </>
  );
}

function SubmittedAssessment({
  application,
  token,
  onRefresh,
}: {
  application: PublicApplication;
  token: string;
  onRefresh: () => void;
}) {
  const status = application.status;
  const answers = application.assessment.answers ?? [];
  const documents = application.assessment.documents;
  const groups = [
    {
      key: "common",
      title: "Sobre você e sua trajetória",
      items: answers.filter((answer) => answer.section === "common"),
    },
    {
      key: "area",
      title: `Perguntas da área · ${application.interest.areaName}`,
      items: answers.filter((answer) => answer.section === "area"),
    },
    {
      key: "job",
      title: `Perguntas específicas · ${application.interest.jobTitle}`,
      items: answers.filter((answer) => answer.section === "job"),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <>
      <section className={`panel status-banner tone-${STATUS_META[status].tone}`}>
        <div className="status-banner-top">
          <span className={`status-pill tone-${STATUS_META[status].tone}`}>
            {STATUS_META[status].label}
          </span>
          <span className="status-updated">
            {application.assessment.submittedAt
              ? `Enviada em ${formatDateTime(application.assessment.submittedAt)}`
              : ""}
          </span>
        </div>
        <h2>
          {status === "aprovado"
            ? "Sua candidatura foi aprovada"
            : "Avaliação recebida pelo RH"}
        </h2>
        <p className="status-banner-lead">
          {status === "aprovado"
            ? "Você já pode seguir para a etapa de admissão e conferir os documentos, as orientações e a integração."
            : "Suas respostas e documentos foram registrados. O RH vai analisar a avaliação e o resultado será atualizado na página de acompanhamento."}
        </p>
        <div className="status-actions">
          {status === "aprovado" ? (
            <Link to="/" search={{ c: token }} className="button button-primary">
              Ir para admissão
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          ) : null}
          <Link
            to="/candidatura"
            search={{ c: token }}
            className={status === "aprovado" ? "button button-secondary" : "button button-primary"}
          >
            Acompanhar candidatura
          </Link>
          <button type="button" className="button button-ghost" onClick={onRefresh}>
            Atualizar status
          </button>
        </div>
      </section>

      {groups.map((group) => (
        <section
          key={group.key}
          className="panel tracking-panel"
          aria-labelledby={`review-${group.key}-title`}
        >
          <div className="panel-header">
            <p className="panel-kicker">Respostas enviadas</p>
            <h2 id={`review-${group.key}-title`}>{group.title}</h2>
          </div>
          <div className="answer-review-list">
            {group.items.map((item) => (
              <div key={item.questionId} className="answer-review">
                <strong>{item.question}</strong>
                <p>{item.answer}</p>
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="panel tracking-panel" aria-labelledby="review-docs-title">
        <div className="panel-header">
          <p className="panel-kicker">Documentos</p>
          <h2 id="review-docs-title">Documentos enviados na avaliação</h2>
          <p>Arquivos recebidos pelo RH junto com as respostas.</p>
        </div>
        {documents.length > 0 ? (
          <ul className="file-list">
            {documents.map((document) => (
              <li key={document.id} className="file-row static">
                <div>
                  <strong>{document.label}</strong>
                  <span>
                    {document.originalName} · {formatBytes(document.size)}
                  </span>
                </div>
                <span className="file-tag">Enviado</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-muted">Nenhum documento foi anexado a esta avaliação.</p>
        )}
      </section>
    </>
  );
}
