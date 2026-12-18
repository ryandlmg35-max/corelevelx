import { useCallback, useEffect, useRef, useState } from "react";
import { copyToClipboard, readApiMessage } from "@/lib/client";
import { formatBRL } from "@/lib/format";
import {
  STATUS_META,
  firstName,
  formatBytes,
  formatDate,
  formatDateTime,
  formatPhoneInput,
  onlyDigits,
  type AdminAction,
  type ApplicationRecord,
  type RecruitmentStatus,
  type StoredFile,
} from "@/lib/recruitment-types";

type ReopenTarget = "inscricao_pendente" | "avaliacao_liberada" | "avaliacao_enviada";

const REOPEN_OPTIONS: Array<{ value: ReopenTarget; label: string }> = [
  { value: "inscricao_pendente", label: "Inscrição — pendente de análise" },
  { value: "avaliacao_liberada", label: "Avaliação liberada — aguardando envio" },
  { value: "avaliacao_enviada", label: "Avaliação enviada — aguardando análise" },
];

const ACTION_GUIDANCE: Record<RecruitmentStatus, string> = {
  inscricao_pendente:
    "Analise os dados pessoais, a vaga de interesse e o currículo. Ao aprovar a inscrição, o candidato é liberado para enviar a avaliação.",
  avaliacao_liberada:
    "A avaliação foi liberada e aguarda o envio do candidato. Você pode reprovar ou reabrir a candidatura para outra etapa.",
  avaliacao_enviada:
    "O candidato enviou respostas e documentos. Analise o material e aprove para liberar a admissão, reprove ou reabra a avaliação para reenvio.",
  aprovado:
    "Candidato aprovado e liberado para a etapa de admissão. Use “Reabrir candidatura” se precisar retomar uma etapa anterior.",
  reprovado:
    "Candidatura reprovada nesta etapa. Use “Reabrir candidatura” para retomar o processo em outra etapa.",
};

const ACTION_NOTICES: Record<AdminAction, string> = {
  liberar_avaliacao: "Inscrição aprovada. A avaliação foi liberada para o candidato.",
  aprovar: "Avaliação aprovada. O candidato foi liberado para a etapa de admissão.",
  reprovar: "Candidatura reprovada nesta etapa.",
  reabrir: "Candidatura reaberta na etapa selecionada.",
};

type CandidateLinks = {
  tracking: string;
  assessment: string | null;
  admission: string | null;
  integration: string | null;
};

function buildLinks(record: ApplicationRecord, origin: string): CandidateLinks {
  const { status, token } = record;
  const assessmentAvailable =
    status === "avaliacao_liberada" || status === "avaliacao_enviada" || status === "aprovado";
  return {
    tracking: `${origin}/candidatura?c=${token}`,
    assessment: assessmentAvailable ? `${origin}/avaliacao?c=${token}` : null,
    admission: status === "aprovado" ? `${origin}/?c=${token}` : null,
    integration: status === "aprovado" ? `${origin}/integracao?c=${token}` : null,
  };
}

function buildMessage(record: ApplicationRecord, links: CandidateLinks): string {
  const name = firstName(record.data.personal.fullName);
  const jobTitle = record.data.interest.jobTitle;
  switch (record.status) {
    case "inscricao_pendente":
      return `Olá, ${name}! Recebemos sua inscrição para a vaga ${jobTitle} (protocolo ${record.protocol}). Acompanhe o andamento por este link: ${links.tracking}`;
    case "avaliacao_liberada":
      return `Olá, ${name}! Sua avaliação para a vaga ${jobTitle} foi liberada. Acesse o link para responder ao questionário e enviar os documentos: ${links.assessment ?? links.tracking}`;
    case "avaliacao_enviada":
      return `Olá, ${name}! Recebemos sua avaliação para a vaga ${jobTitle} (protocolo ${record.protocol}). O RH vai analisar e o resultado será atualizado neste link: ${links.tracking}`;
    case "aprovado":
      return `Olá, ${name}! Sua candidatura para a vaga ${jobTitle} foi aprovada. Continue o processo pela etapa de admissão: ${links.admission ?? links.tracking}\n\nAcompanhamento: ${links.tracking}`;
    case "reprovado":
      return `Olá, ${name}! Agradecemos sua participação no processo para a vaga ${jobTitle}. Seu processo foi encerrado nesta etapa. Você pode consultar o histórico por este link: ${links.tracking}`;
    default:
      return `Olá, ${name}! Acompanhe sua candidatura para a vaga ${jobTitle} por este link: ${links.tracking}`;
  }
}

function suggestReopenTarget(record: ApplicationRecord): ReopenTarget {
  const allowed: ReopenTarget[] = ["inscricao_pendente", "avaliacao_liberada", "avaliacao_enviada"];
  if (record.status === "reprovado") {
    const history = record.data.history;
    const rejectedIndex = history.map((entry) => entry.status).lastIndexOf("reprovado");
    for (let i = rejectedIndex - 1; i >= 0; i -= 1) {
      const status = history[i].status;
      if ((allowed as string[]).includes(status)) return status as ReopenTarget;
    }
    return record.data.assessment ? "avaliacao_enviada" : "avaliacao_liberada";
  }
  if (record.status === "aprovado") return "avaliacao_enviada";
  if (record.status === "avaliacao_enviada") return "avaliacao_liberada";
  if (record.status === "avaliacao_liberada") return "inscricao_pendente";
  return "avaliacao_liberada";
}

function FileRow({
  file,
  token,
}: {
  file: StoredFile;
  token: string;
}) {
  return (
    <li className="file-row">
      <div>
        <strong>{file.label}</strong>
        <span>
          {file.originalName} · {formatBytes(file.size)} · {formatDateTime(file.uploadedAt)}
        </span>
      </div>
      <a
        className="button button-secondary admin-file-button"
        href={`/api/admin/files?token=${token}&fileId=${encodeURIComponent(file.id)}`}
        download
      >
        Baixar
      </a>
    </li>
  );
}

export function AdminApplicationDrawer({
  token,
  onClose,
  onUpdated,
  onAuthLost,
}: {
  token: string;
  onClose: () => void;
  onUpdated: (application: ApplicationRecord) => void;
  onAuthLost: () => void;
}) {
  const [detail, setDetail] = useState<ApplicationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState<AdminAction | "">("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenTarget, setReopenTarget] = useState<ReopenTarget>("avaliacao_liberada");
  const [copyState, setCopyState] = useState<{
    key: string;
    ok: boolean;
    message: string;
  } | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/applications/${token}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (response.status === 401) {
        onAuthLost();
        return;
      }
      const payload = (await response.json().catch(() => null)) as {
        application?: ApplicationRecord;
      } | null;
      if (!response.ok) {
        throw new Error(
          readApiMessage(payload, "Não foi possível carregar a candidatura. Tente novamente."),
        );
      }
      if (!payload?.application) {
        throw new Error("Resposta inválida ao carregar a candidatura.");
      }
      setDetail(payload.application);
      setReopenTarget(suggestReopenTarget(payload.application));
      setRejectNote("");
      setRejectOpen(false);
      setReopenOpen(false);
      setActionError("");
      setActionNotice("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível carregar a candidatura. Tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  }, [token, onAuthLost]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, [onClose]);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  async function runAction(
    action: AdminAction,
    options: { note?: string; targetStatus?: RecruitmentStatus } = {},
  ) {
    if (busyAction) return;
    setBusyAction(action);
    setActionError("");
    setActionNotice("");
    try {
      const response = await fetch(`/api/admin/applications/${token}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action,
          note: options.note,
          targetStatus: options.targetStatus,
        }),
      });
      if (response.status === 401) {
        onAuthLost();
        return;
      }
      const payload = (await response.json().catch(() => null)) as {
        application?: ApplicationRecord;
      } | null;
      if (!response.ok) {
        throw new Error(
          readApiMessage(payload, "Não foi possível concluir a ação. Tente novamente."),
        );
      }
      if (!payload?.application) {
        throw new Error("Resposta inválida ao atualizar a candidatura.");
      }
      const updated = payload.application;
      setDetail(updated);
      onUpdated(updated);
      setRejectOpen(false);
      setRejectNote("");
      setReopenOpen(false);
      setReopenTarget(suggestReopenTarget(updated));
      setActionNotice(ACTION_NOTICES[action]);
    } catch (cause) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível concluir a ação. Tente novamente.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleCopy(key: string, text: string, successMessage: string) {
    const ok = await copyToClipboard(text);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    setCopyState({
      key,
      ok,
      message: ok
        ? successMessage
        : "Não foi possível copiar automaticamente. Selecione o texto e copie manualmente.",
    });
    copyTimer.current = setTimeout(() => setCopyState(null), 3200);
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const status = detail?.status ?? null;
  const links = detail ? buildLinks(detail, origin) : null;
  const message = detail && links ? buildMessage(detail, links) : "";
  const phoneDigits = detail ? onlyDigits(detail.data.personal.phone) : "";
  const whatsappNumber =
    phoneDigits.length >= 12 && phoneDigits.startsWith("55")
      ? phoneDigits
      : `55${phoneDigits}`;
  const whatsappUrl =
    phoneDigits.length >= 10 && message
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
      : null;

  const linkRows = links
    ? [
        {
          key: "tracking",
          label: "Acompanhamento",
          description: "Status, histórico e próximos passos do candidato.",
          url: links.tracking,
          unavailable: "",
        },
        {
          key: "assessment",
          label: "Avaliação",
          description: "Questionário e envio de documentos.",
          url: links.assessment,
          unavailable: "Disponível após o RH liberar a avaliação.",
        },
        {
          key: "admission",
          label: "Admissão",
          description: "Página de aprovação e integração admissional com pagamento Pix.",
          url: links.admission,
          unavailable: "Disponível após a aprovação final da candidatura.",
        },
        {
          key: "integration",
          label: "Integração admissional",
          description: "Documentos, endereço, orientações e pagamento da taxa via Pix.",
          url: links.integration,
          unavailable: "Disponível após a aprovação final da candidatura.",
        },
      ]
    : [];

  const busy = Boolean(busyAction);
  const reopenOptions = status
    ? REOPEN_OPTIONS.filter((option) => option.value !== status)
    : [];

  return (
    <div
      className="admin-drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        className="admin-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-drawer-title"
        tabIndex={-1}
      >
        <header className="drawer-header">
          <div className="drawer-header-copy">
            <p className="panel-kicker">
              Candidatura{detail ? ` · ${detail.protocol}` : ""}
            </p>
            <h2 id="admin-drawer-title">
              {detail ? detail.data.personal.fullName : "Detalhes da candidatura"}
            </h2>
            {detail ? (
              <p className="drawer-subtitle">
                {detail.data.interest.jobTitle} · {detail.data.interest.areaName}
              </p>
            ) : null}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label="Fechar detalhes da candidatura"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="drawer-body">
          {loading && !detail ? (
            <p className="admin-muted" role="status">
              Carregando candidatura…
            </p>
          ) : null}

          {error && !detail ? (
            <div className="notice error" role="alert">
              <p>{error}</p>
              <button
                type="button"
                className="button button-secondary admin-small-button"
                onClick={() => void loadDetail()}
                disabled={loading}
              >
                Tentar novamente
              </button>
            </div>
          ) : null}

          {detail && status && links ? (
            <>
              <section className="admin-action-panel" aria-label="Ações da candidatura">
                <div className="admin-action-status">
                  <span className={`status-pill tone-${STATUS_META[status].tone}`}>
                    {STATUS_META[status].label}
                  </span>
                  <p>{ACTION_GUIDANCE[status]}</p>
                </div>

                <div className="admin-action-buttons">
                  {status === "inscricao_pendente" ? (
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => void runAction("liberar_avaliacao")}
                      disabled={busy}
                    >
                      {busyAction === "liberar_avaliacao"
                        ? "Liberando avaliação…"
                        : "Aprovar inscrição e liberar avaliação"}
                    </button>
                  ) : null}

                  {status === "avaliacao_enviada" ? (
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => void runAction("aprovar")}
                      disabled={busy}
                    >
                      {busyAction === "aprovar" ? "Aprovando…" : "Aprovar candidatura"}
                    </button>
                  ) : null}

                  {status === "avaliacao_enviada" ? (
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => void runAction("reabrir", { targetStatus: "avaliacao_liberada" })}
                      disabled={busy}
                    >
                      {busyAction === "reabrir" ? "Reabrindo…" : "Reabrir avaliação para reenvio"}
                    </button>
                  ) : null}

                  {status !== "inscricao_pendente" ? (
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => {
                        setReopenOpen((open) => !open);
                        setRejectOpen(false);
                      }}
                      disabled={busy}
                    >
                      {status === "aprovado" || status === "reprovado"
                        ? "Reabrir candidatura"
                        : "Reabrir em outra etapa"}
                    </button>
                  ) : null}

                  {status !== "aprovado" && status !== "reprovado" ? (
                    <button
                      type="button"
                      className="button admin-button-danger-outline"
                      onClick={() => {
                        setRejectOpen((open) => !open);
                        setReopenOpen(false);
                      }}
                      disabled={busy}
                    >
                      Reprovar
                    </button>
                  ) : null}
                </div>

                {actionError ? (
                  <p className="notice error" role="alert">
                    {actionError}
                  </p>
                ) : null}
                {actionNotice ? (
                  <p className="notice success" role="status">
                    {actionNotice}
                  </p>
                ) : null}
                {loading ? (
                  <p className="admin-muted" role="status">
                    Atualizando dados da candidatura…
                  </p>
                ) : null}

                {rejectOpen ? (
                  <div className="admin-confirm-box is-danger">
                    <p className="admin-confirm-label">Reprovar candidatura nesta etapa</p>
                    <p className="field-hint">
                      A reprovação encerra o processo nesta etapa. Você poderá reabrir depois, se
                      necessário.
                    </p>
                    <label htmlFor="reject-note" className="admin-sub-label">
                      Motivo / observação para o candidato (opcional)
                    </label>
                    <textarea
                      id="reject-note"
                      rows={3}
                      maxLength={1000}
                      value={rejectNote}
                      onChange={(event) => setRejectNote(event.currentTarget.value)}
                      placeholder="Ex.: Não atendeu aos requisitos de disponibilidade de horário para a vaga."
                      disabled={busy}
                    />
                    <p className="field-hint">
                      Esse texto será exibido ao candidato na página de acompanhamento. Deixe em
                      branco para não exibir observação.
                    </p>
                    <div className="admin-confirm-actions">
                      <button
                        type="button"
                        className="button admin-button-danger"
                        onClick={() => void runAction("reprovar", { note: rejectNote })}
                        disabled={busy}
                      >
                        {busyAction === "reprovar" ? "Reprovando…" : "Confirmar reprovação"}
                      </button>
                      <button
                        type="button"
                        className="button button-ghost"
                        onClick={() => {
                          setRejectOpen(false);
                          setRejectNote("");
                        }}
                        disabled={busy}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : null}

                {reopenOpen ? (
                  <div className="admin-confirm-box">
                    <label htmlFor="reopen-target" className="admin-confirm-label">
                      Reabrir candidatura na etapa
                    </label>
                    <select
                      id="reopen-target"
                      value={reopenTarget}
                      onChange={(event) => setReopenTarget(event.currentTarget.value as ReopenTarget)}
                      disabled={busy}
                    >
                      {reopenOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <p className="field-hint">
                      O candidato volta a agir conforme a etapa escolhida. O histórico é preservado
                      e a observação de reprovação é removida.
                    </p>
                    <div className="admin-confirm-actions">
                      <button
                        type="button"
                        className="button button-primary"
                        onClick={() => void runAction("reabrir", { targetStatus: reopenTarget })}
                        disabled={busy}
                      >
                        {busyAction === "reabrir" ? "Reabrindo…" : "Confirmar reabertura"}
                      </button>
                      <button
                        type="button"
                        className="button button-ghost"
                        onClick={() => setReopenOpen(false)}
                        disabled={busy}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : null}
              </section>

              <section className="drawer-section">
                <h3>Resumo da candidatura</h3>
                <div className="admin-info-grid">
                  <div>
                    <span>Protocolo</span>
                    <strong>{detail.protocol}</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong>
                      <span className={`status-pill tone-${STATUS_META[status].tone}`}>
                        {STATUS_META[status].label}
                      </span>
                    </strong>
                  </div>
                  <div>
                    <span>Recebida em</span>
                    <strong>{formatDateTime(detail.createdAt)}</strong>
                  </div>
                  <div>
                    <span>Última atualização</span>
                    <strong>{formatDateTime(detail.updatedAt)}</strong>
                  </div>
                  <div>
                    <span>Vaga</span>
                    <strong>{detail.data.interest.jobTitle}</strong>
                  </div>
                  <div>
                    <span>Área</span>
                    <strong>{detail.data.interest.areaName}</strong>
                  </div>
                  <div>
                    <span>Cidade de atuação</span>
                    <strong>{detail.data.interest.cityLabel}</strong>
                  </div>
                  <div>
                    <span>Disponibilidade</span>
                    <strong>{detail.data.interest.scheduleLabel}</strong>
                  </div>
                  <div>
                    <span>Modalidade</span>
                    <strong>{detail.data.interest.modality}</strong>
                  </div>
                  <div>
                    <span>Faixa salarial</span>
                    <strong>
                      {formatBRL(detail.data.interest.salaryMin)} a{" "}
                      {formatBRL(detail.data.interest.salaryMax)}
                    </strong>
                  </div>
                  <div>
                    <span>Consentimento LGPD</span>
                    <strong>
                      {detail.data.lgpdAcceptedAt
                        ? `Aceito em ${formatDateTime(detail.data.lgpdAcceptedAt)}`
                        : "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Arquivos recebidos</span>
                    <strong>
                      {detail.data.files.length + (detail.data.assessment?.documents.length ?? 0)}{" "}
                      arquivo(s)
                    </strong>
                  </div>
                </div>
              </section>

              <section className="drawer-section">
                <h3>Dados pessoais e contato</h3>
                <div className="admin-info-grid">
                  <div>
                    <span>Nome completo</span>
                    <strong>{detail.data.personal.fullName}</strong>
                  </div>
                  <div>
                    <span>CPF</span>
                    <strong>{detail.data.personal.cpf}</strong>
                  </div>
                  <div>
                    <span>Data de nascimento</span>
                    <strong>{formatDate(detail.data.personal.birthDate)}</strong>
                  </div>
                  <div>
                    <span>E-mail</span>
                    <strong>
                      <a href={`mailto:${detail.data.personal.email}`}>
                        {detail.data.personal.email}
                      </a>
                    </strong>
                  </div>
                  <div>
                    <span>Telefone / WhatsApp</span>
                    <strong>
                      <a href={`tel:+55${phoneDigits}`}>
                        {formatPhoneInput(detail.data.personal.phone)}
                      </a>
                    </strong>
                  </div>
                  <div>
                    <span>Cidade / UF</span>
                    <strong>
                      {detail.data.personal.residenceCity}/{detail.data.personal.residenceState}
                    </strong>
                  </div>
                </div>
              </section>

              <section className="drawer-section">
                <h3>Currículo e apresentação</h3>
                {detail.data.summary ? (
                  <div className="admin-summary-text">
                    <span>Resumo profissional informado</span>
                    <p>{detail.data.summary}</p>
                  </div>
                ) : (
                  <p className="admin-muted">O candidato não informou resumo profissional.</p>
                )}
                {detail.data.files.length > 0 ? (
                  <ul className="file-list">
                    {detail.data.files.map((file) => (
                      <FileRow key={file.id} file={file} token={detail.token} />
                    ))}
                  </ul>
                ) : (
                  <p className="admin-muted">Nenhum arquivo de inscrição encontrado.</p>
                )}
              </section>

              <section className="drawer-section">
                <h3>Avaliação — respostas</h3>
                {detail.data.assessment ? (
                  <>
                    <p className="admin-muted">
                      Enviada em {formatDateTime(detail.data.assessment.submittedAt)}.
                    </p>
                    {(() => {
                      const answers = detail.data.assessment?.answers ?? [];
                      const groups = [
                        {
                          key: "common",
                          title: "Sobre você e sua trajetória",
                          items: answers.filter((answer) => answer.section === "common"),
                        },
                        {
                          key: "area",
                          title: `Perguntas da área · ${detail.data.interest.areaName}`,
                          items: answers.filter((answer) => answer.section === "area"),
                        },
                        {
                          key: "job",
                          title: `Perguntas específicas · ${detail.data.interest.jobTitle}`,
                          items: answers.filter((answer) => answer.section === "job"),
                        },
                      ].filter((group) => group.items.length > 0);
                      if (groups.length === 0) {
                        return <p className="admin-muted">Nenhuma resposta registrada.</p>;
                      }
                      return groups.map((group) => (
                        <div key={group.key} className="admin-answer-group">
                          <h4>{group.title}</h4>
                          <div className="answer-review-list">
                            {group.items.map((item) => (
                              <div key={item.questionId} className="answer-review">
                                <strong>{item.question}</strong>
                                <p>{item.answer}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ));
                    })()}
                  </>
                ) : (
                  <p className="admin-muted">
                    O candidato ainda não enviou a avaliação. As respostas aparecerão aqui quando
                    ele concluir esta etapa.
                  </p>
                )}
              </section>

              {detail.data.assessment ? (
                <section className="drawer-section">
                  <h3>Documentos enviados na avaliação</h3>
                  {detail.data.assessment.documents.length > 0 ? (
                    <ul className="file-list">
                      {detail.data.assessment.documents.map((file) => (
                        <FileRow key={file.id} file={file} token={detail.token} />
                      ))}
                    </ul>
                  ) : (
                    <p className="admin-muted">Nenhum documento foi enviado na avaliação.</p>
                  )}
                </section>
              ) : null}

              <section className="drawer-section">
                <h3>Histórico</h3>
                <ol className="timeline">
                  {detail.data.history.map((entry, index) => (
                    <li key={`${entry.at}-${entry.status}-${index}`} className="timeline-item">
                      <span
                        className={`timeline-dot tone-${STATUS_META[entry.status].tone}`}
                        aria-hidden="true"
                      />
                      <div>
                        <strong>{STATUS_META[entry.status].label}</strong>
                        <span>{formatDateTime(entry.at)}</span>
                        {entry.note ? <p className="timeline-note">{entry.note}</p> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="drawer-section">
                <h3>Links e mensagem para o candidato</h3>
                <p className="drawer-section-lead">
                  Envie somente para o próprio candidato, pelo canal oficial. Os links dão acesso
                  aos dados da candidatura; não os compartilhe em grupos ou listas.
                </p>

                <div className="candidate-link-list">
                  {linkRows.map((row) => (
                    <div key={row.key} className="candidate-link-row">
                      <div className="candidate-link-copy">
                        <strong>{row.label}</strong>
                        <span>{row.description}</span>
                        {row.url ? <code>{row.url}</code> : <em>{row.unavailable}</em>}
                      </div>
                      {row.url ? (
                        <div className="candidate-link-actions">
                          <button
                            type="button"
                            className="button button-secondary admin-small-button"
                            onClick={() =>
                              void handleCopy(row.key, row.url ?? "", `${row.label}: link copiado.`)
                            }
                          >
                            Copiar link
                          </button>
                          <a
                            className="button button-ghost admin-small-button"
                            href={row.url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Abrir
                          </a>
                        </div>
                      ) : null}
                      {copyState?.key === row.key ? (
                        <span
                          className={`copy-feedback${copyState.ok ? "" : " error"}`}
                          role="status"
                        >
                          {copyState.message}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>

                <div className="candidate-message-box">
                  <div className="candidate-message-head">
                    <strong>Mensagem pronta para WhatsApp</strong>
                    <span>Texto ajustado conforme a etapa atual da candidatura</span>
                  </div>
                  <textarea
                    readOnly
                    rows={6}
                    value={message}
                    aria-label="Mensagem sugerida para o candidato"
                    onFocus={(event) => event.currentTarget.select()}
                  />
                  <div className="candidate-message-actions">
                    <button
                      type="button"
                      className="button button-secondary admin-small-button"
                      onClick={() => void handleCopy("message", message, "Mensagem copiada.")}
                    >
                      Copiar mensagem
                    </button>
                    {whatsappUrl ? (
                      <a
                        className="button button-primary admin-small-button"
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Enviar pelo WhatsApp
                      </a>
                    ) : null}
                    {copyState?.key === "message" ? (
                      <span
                        className={`copy-feedback${copyState.ok ? "" : " error"}`}
                        role="status"
                      >
                        {copyState.message}
                      </span>
                    ) : null}
                  </div>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
