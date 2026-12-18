import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { readApiMessage } from "@/lib/client";
import {
  STATUS_META,
  formatDateTime,
  type PublicApplication,
} from "@/lib/recruitment-types";
import { useDocumentTitle } from "@/lib/portal";
import {
  removeSavedApplication,
  useSavedApplications,
} from "@/lib/saved-applications";

export const Route = createFileRoute("/minhas-candidaturas")({
  head: () => ({
    meta: [{ title: "Minhas candidaturas | Portal RH" }],
  }),
  component: MyApplicationsPage,
});

type LiveState = {
  loading: boolean;
  application: PublicApplication | null;
  error: string;
  missing: boolean;
};

function MyApplicationsPage() {
  useDocumentTitle("Minhas candidaturas");
  const saved = useSavedApplications();
  const [live, setLive] = useState<Record<string, LiveState>>({});
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (saved.length === 0) {
      setLive({});
      return;
    }

    const controller = new AbortController();
    setLive((previous) => {
      const next: Record<string, LiveState> = {};
      for (const entry of saved) {
        const existing = previous[entry.token];
        next[entry.token] = {
          loading: true,
          application: existing?.application ?? null,
          error: "",
          missing: false,
        };
      }
      return next;
    });

    for (const entry of saved) {
      const token = entry.token;
      fetch(`/api/applications/${token}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal,
      })
        .then(async (response) => {
          const payload = (await response.json().catch(() => null)) as {
            application?: PublicApplication;
          } | null;
          if (controller.signal.aborted) return;
          if (response.status === 404) {
            setLive((previous) => ({
              ...previous,
              [token]: {
                loading: false,
                application: null,
                error: readApiMessage(
                  payload,
                  "Candidatura não encontrada. Ela pode ter sido removida do armazenamento do portal.",
                ),
                missing: true,
              },
            }));
            return;
          }
          if (!response.ok || !payload?.application || typeof payload.application !== "object") {
            throw new Error(
              readApiMessage(payload, "Não foi possível atualizar o status desta candidatura agora."),
            );
          }
          const application = payload.application;
          setLive((previous) => ({
            ...previous,
            [token]: {
              loading: false,
              application,
              error: "",
              missing: false,
            },
          }));
        })
        .catch((cause) => {
          if (controller.signal.aborted) return;
          setLive((previous) => ({
            ...previous,
            [token]: {
              loading: false,
              application: previous[token]?.application ?? null,
              error:
                cause instanceof Error
                  ? cause.message
                  : "Não foi possível atualizar o status desta candidatura agora.",
              missing: false,
            },
          }));
        });
    }

    return () => controller.abort();
  }, [saved, refreshKey]);

  const hasSaved = saved.length > 0;

  return (
    <>
      <header className="page-header">
        <div className="page-header-copy">
          <p className="page-kicker">Área do candidato</p>
          <h1>Minhas candidaturas</h1>
          <p className="page-lead">
            Acompanhe aqui as candidaturas enviadas ou abertas por link neste navegador, sem
            precisar guardar o endereço de cada uma.
          </p>
        </div>
        <div className="saved-header-actions">
          <Link to="/inscricao" className="button button-primary">
            Fazer nova inscrição
          </Link>
          {hasSaved ? (
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setRefreshKey((value) => value + 1)}
            >
              Atualizar status
            </button>
          ) : null}
        </div>
      </header>

      {!hasSaved ? (
        <section className="panel state-panel" aria-labelledby="saved-empty-title">
          <p className="page-kicker">Nenhuma candidatura salva</p>
          <h2 id="saved-empty-title">Você ainda não tem candidaturas neste navegador</h2>
          <p className="state-lead">
            Ao enviar uma inscrição, ela aparece automaticamente aqui. Se você abrir um link de
            acompanhamento enviado pelo RH, a candidatura também passa a aparecer nesta lista.
          </p>
          <ul className="state-list">
            <li>As candidaturas ficam salvas somente neste navegador e neste aparelho.</li>
            <li>
              Se você recebeu um link de acompanhamento, abra-o uma vez para que a candidatura
              apareça aqui.
            </li>
            <li>
              Em outro aparelho, ou se limpar os dados do navegador, use o link individual de
              acompanhamento.
            </li>
          </ul>
          <div className="state-actions">
            <Link to="/inscricao" className="button button-primary">
              Fazer inscrição
            </Link>
          </div>
        </section>
      ) : (
        <>
          <p className="notice info saved-privacy-note">
            <strong>Privacidade:</strong> esta lista fica salva apenas neste navegador. Em outro
            aparelho, ou se você limpar os dados do navegador, use o seu link individual de
            acompanhamento.
          </p>

          <div className="saved-list" aria-live="polite">
            {saved.map((entry) => {
              const state = live[entry.token];
              const application = state?.application ?? null;
              const status = application?.status ?? null;
              const meta = status ? STATUS_META[status] : null;
              const fullName = application?.candidate.fullName || entry.fullName;
              const jobTitle = application?.interest.jobTitle || entry.jobTitle;
              const areaName = application?.interest.areaName || entry.areaName;
              const cityLabel = application?.interest.cityLabel || entry.cityLabel;
              const protocol = application?.protocol || entry.protocol;

              return (
                <article key={entry.token} className="panel saved-card">
                  <div className="saved-card-top">
                    <div className="saved-card-title">
                      <p className="panel-kicker">
                        Candidatura{protocol ? ` · ${protocol}` : ""}
                      </p>
                      <h2>{jobTitle || "Candidatura enviada"}</h2>
                      {fullName ? <p className="saved-card-name">{fullName}</p> : null}
                    </div>
                    {meta ? (
                      <span className={`status-pill tone-${meta.tone}`}>{meta.label}</span>
                    ) : state?.loading ? (
                      <span className="status-pill tone-pending">Atualizando…</span>
                    ) : null}
                  </div>

                  <div className="saved-card-meta">
                    {areaName ? (
                      <span>
                        <strong>Área:</strong> {areaName}
                      </span>
                    ) : null}
                    {cityLabel ? (
                      <span>
                        <strong>Cidade:</strong> {cityLabel}
                      </span>
                    ) : null}
                    <span>
                      <strong>Salva em:</strong> {formatDateTime(entry.savedAt)}
                    </span>
                    {application ? (
                      <span>
                        <strong>Última atualização:</strong> {formatDateTime(application.updatedAt)}
                      </span>
                    ) : null}
                  </div>

                  {state?.error ? (
                    <p className="notice error" role="alert">
                      {state.error}
                    </p>
                  ) : null}

                  <div className="saved-card-actions">
                    <Link
                      to="/candidatura"
                      search={{ c: entry.token }}
                      className="button button-primary"
                    >
                      Acompanhar candidatura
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
                    {status === "avaliacao_liberada" ? (
                      <Link
                        to="/avaliacao"
                        search={{ c: entry.token }}
                        className="button button-secondary"
                      >
                        Responder avaliação
                      </Link>
                    ) : null}
                    {status === "aprovado" ? (
                      <Link
                        to="/"
                        search={{ c: entry.token }}
                        className="button button-secondary"
                      >
                        Ir para admissão
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      className="button button-ghost"
                      onClick={() => removeSavedApplication(entry.token)}
                    >
                      Remover deste navegador
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="form-note saved-footer-note">
            Remover uma candidatura desta lista apaga apenas o atalho salvo neste navegador; a
            inscrição continua registrada no portal.
          </p>
        </>
      )}
    </>
  );
}
