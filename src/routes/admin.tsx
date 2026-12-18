import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminApplicationDrawer } from "@/components/AdminApplicationDrawer";
import { copyToClipboard, readApiMessage } from "@/lib/client";
import {
  RECRUITMENT_STATUSES,
  STATUS_META,
  formatDateTime,
  toAdminSummary,
  type AdminApplicationSummary,
  type ApplicationRecord,
  type RecruitmentStatus,
} from "@/lib/recruitment-types";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel administrativo | Portal RH" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

type StorageMode = "supabase" | "local" | "unconfigured";

type AdminSession = {
  configured: boolean;
  authenticated: boolean;
  storage: StorageMode;
  storageReason: string | null;
  sessionHours: number;
};

type StatusFilter = "todas" | RecruitmentStatus;

const FILTER_ORDER: StatusFilter[] = ["todas", ...RECRUITMENT_STATUSES];

const METRIC_DEFS: Array<{
  filter: StatusFilter;
  label: string;
  note: string;
  tone?: string;
}> = [
  { filter: "todas", label: "Total de candidaturas", note: "Recebidas pelo portal" },
  {
    filter: "inscricao_pendente",
    label: "Inscrições pendentes",
    note: "Aguardando análise do RH",
    tone: "pending",
  },
  {
    filter: "avaliacao_liberada",
    label: "Avaliações liberadas",
    note: "Aguardando o candidato",
    tone: "info",
  },
  {
    filter: "avaliacao_enviada",
    label: "Avaliações enviadas",
    note: "Prontas para análise",
    tone: "review",
  },
  {
    filter: "aprovado",
    label: "Aprovados",
    note: "Liberados para admissão",
    tone: "success",
  },
  {
    filter: "reprovado",
    label: "Reprovados",
    note: "Processo encerrado",
    tone: "danger",
  },
];

const STATUS_FILTER_LABELS: Record<StatusFilter, string> = {
  todas: "Todas",
  inscricao_pendente: "Inscrições pendentes",
  avaliacao_liberada: "Avaliações liberadas",
  avaliacao_enviada: "Avaliações enviadas",
  aprovado: "Aprovados",
  reprovado: "Reprovados",
};

function normalizeForSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function parseSession(payload: unknown): AdminSession | null {
  if (!payload || typeof payload !== "object") return null;
  const raw = payload as Record<string, unknown>;
  const storage: StorageMode =
    raw.storage === "supabase" || raw.storage === "local" ? raw.storage : "unconfigured";
  return {
    configured: raw.configured === true,
    authenticated: raw.authenticated === true,
    storage,
    storageReason:
      typeof raw.storageReason === "string" && raw.storageReason.trim()
        ? raw.storageReason.trim()
        : null,
    sessionHours:
      typeof raw.sessionHours === "number" && Number.isFinite(raw.sessionHours)
        ? raw.sessionHours
        : 8,
  };
}

function parseApplications(payload: unknown): AdminApplicationSummary[] {
  if (!payload || typeof payload !== "object") return [];
  const raw = (payload as { applications?: unknown }).applications;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is AdminApplicationSummary =>
      Boolean(
        item &&
          typeof item === "object" &&
          typeof (item as { token?: unknown }).token === "string" &&
          typeof (item as { protocol?: unknown }).protocol === "string",
      ),
  );
}

function storageLabel(storage: StorageMode): string {
  if (storage === "supabase") return "Supabase conectado";
  if (storage === "local") return "Armazenamento local (dev)";
  return "Armazenamento não configurado";
}

function storageBadgeClass(storage: StorageMode): string {
  if (storage === "local") return "admin-badge is-local";
  if (storage === "unconfigured") return "admin-badge is-danger";
  return "admin-badge";
}

function AdminPage() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [applications, setApplications] = useState<AdminApplicationSummary[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("todas");
  const [search, setSearch] = useState("");
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [copyNotice, setCopyNotice] = useState("");
  const listRequestRef = useRef(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.title = "Painel administrativo | Portal RH";
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleAuthLost = useCallback(
    (message = "Sua sessão expirou. Entre novamente com a senha do painel.") => {
      listRequestRef.current += 1;
      setApplications([]);
      setListLoading(false);
      setListError("");
      setSelectedToken(null);
      setSession((previous) => (previous ? { ...previous, authenticated: false } : previous));
      setLoginError(message);
    },
    [],
  );

  const loadApplications = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    const id = ++listRequestRef.current;
    if (!silent) setListLoading(true);
    setListError("");
    try {
      const response = await fetch("/api/admin/applications", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (response.status === 401) {
        handleAuthLost();
        return;
      }
      const payload = (await response.json().catch(() => null)) as {
        applications?: unknown;
        storage?: unknown;
      } | null;
      if (!response.ok) {
        throw new Error(
          readApiMessage(payload, "Não foi possível carregar as candidaturas agora. Tente novamente."),
        );
      }
      if (id !== listRequestRef.current) return;
      setApplications(parseApplications(payload));
      const storage = payload?.storage;
      if (storage === "supabase" || storage === "local" || storage === "unconfigured") {
        setSession((previous) =>
          previous ? { ...previous, storage, storageReason: null } : previous,
        );
      }
    } catch (cause) {
      if (id !== listRequestRef.current) return;
      setListError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível carregar as candidaturas agora. Tente novamente.",
      );
    } finally {
      if (id === listRequestRef.current && !silent) setListLoading(false);
    }
  }, [handleAuthLost]);

  const loadSession = useCallback(async () => {
    setSessionLoading(true);
    setSessionError("");
    try {
      const response = await fetch("/api/admin/session", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readApiMessage(payload, "Não foi possível verificar a sessão do painel."));
      }
      const parsed = parseSession(payload);
      if (!parsed) {
        throw new Error("Resposta inválida ao verificar a sessão do painel.");
      }
      setSession(parsed);
      if (parsed.authenticated) {
        void loadApplications();
      }
    } catch (cause) {
      setSessionError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível verificar a sessão do painel.",
      );
    } finally {
      setSessionLoading(false);
    }
  }, [loadApplications]);

  useEffect(() => {
    void loadSession();
    return () => {
      listRequestRef.current += 1;
    };
  }, [loadSession]);

  useEffect(() => {
    if (!session?.authenticated) return;
    const refresh = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void loadApplications({ silent: true });
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const interval = window.setInterval(refresh, 12000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [session?.authenticated, loadApplications]);

  const handleCloseDrawer = useCallback(() => {
    setSelectedToken(null);
  }, []);

  const handleApplicationUpdated = useCallback((updated: ApplicationRecord) => {
    setApplications((previous) => {
      const summary = toAdminSummary(updated);
      const exists = previous.some((item) => item.token === updated.token);
      if (!exists) return [summary, ...previous];
      return previous.map((item) => (item.token === updated.token ? summary : item));
    });
  }, []);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loggingIn) return;
    if (!password) {
      setLoginError("Informe a senha do painel.");
      return;
    }
    setLoggingIn(true);
    setLoginError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          readApiMessage(payload, "Não foi possível entrar no painel. Tente novamente."),
        );
      }
      setPassword("");
      setShowPassword(false);
      setSession((previous) =>
        previous ? { ...previous, authenticated: true } : previous,
      );
      void loadApplications();
    } catch (cause) {
      setLoginError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível entrar no painel. Tente novamente.",
      );
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers: { Accept: "application/json" },
      });
    } catch {
      // a sessão local ainda é encerrada abaixo
    }
    listRequestRef.current += 1;
    setApplications([]);
    setListLoading(false);
    setListError("");
    setSelectedToken(null);
    setStatusFilter("todas");
    setSearch("");
    setLoginError("");
    setCopyNotice("");
    setSession((previous) => (previous ? { ...previous, authenticated: false } : previous));
    setLoggingOut(false);
  }

  async function handleCopyRegistrationLink() {
    if (typeof window === "undefined") return;
    const ok = await copyToClipboard(`${window.location.origin}/inscricao`);
    setCopyNotice(
      ok ? "Link de inscrição copiado." : "Não foi possível copiar o link de inscrição.",
    );
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopyNotice(""), 3200);
  }

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = {
      todas: applications.length,
      inscricao_pendente: 0,
      avaliacao_liberada: 0,
      avaliacao_enviada: 0,
      aprovado: 0,
      reprovado: 0,
    };
    for (const application of applications) {
      if (application.status in result) result[application.status] += 1;
    }
    return result;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const query = normalizeForSearch(search.trim());
    return applications.filter((application) => {
      if (statusFilter !== "todas" && application.status !== statusFilter) return false;
      if (!query) return true;
      const haystack = normalizeForSearch(
        [
          application.fullName,
          application.email,
          application.phone,
          application.protocol,
          application.jobTitle,
          application.areaName,
          application.cityLabel,
        ].join(" "),
      );
      return haystack.includes(query);
    });
  }, [applications, search, statusFilter]);

  const filtersActive = statusFilter !== "todas" || search.trim().length > 0;
  const hasApplications = applications.length > 0;

  const registrationUrl =
    typeof window !== "undefined" ? `${window.location.origin}/inscricao` : "/inscricao";

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#conteudo-admin">
        Ir para o conteúdo
      </a>

      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <a href="/admin" className="brand" aria-label="Painel administrativo do Portal RH">
            <span className="brand-mark">
              <img src="/logo-rh.jpg" alt="" />
            </span>
            <span className="brand-copy">
              <strong>Portal RH</strong>
              <span>Painel administrativo</span>
            </span>
          </a>
          <div className="admin-topbar-side">
            {session ? (
              <span className={storageBadgeClass(session.storage)}>
                {storageLabel(session.storage)}
              </span>
            ) : null}
            {session?.authenticated ? (
              <>
                <a
                  href="/"
                  className="header-link"
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir portal
                </a>
                <button
                  type="button"
                  className="button button-secondary admin-topbar-button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                >
                  {loggingOut ? "Saindo…" : "Sair"}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </header>

      <main id="conteudo-admin" className="admin-main" tabIndex={-1}>
        {sessionLoading && !session ? (
          <p className="loading-state" role="status">
            Verificando sessão do painel administrativo…
          </p>
        ) : null}

        {!sessionLoading && !session && sessionError ? (
          <section className="panel admin-state-panel" role="alert">
            <p className="page-kicker">Painel administrativo</p>
            <h1>Não foi possível verificar a sessão</h1>
            <p className="state-lead">{sessionError}</p>
            <div className="state-actions">
              <button
                type="button"
                className="button button-primary"
                onClick={() => void loadSession()}
              >
                Tentar novamente
              </button>
            </div>
          </section>
        ) : null}

        {session && !session.configured ? (
          <section className="panel admin-state-panel" aria-labelledby="admin-unconfigured-title">
            <p className="page-kicker">Painel administrativo</p>
            <h1 id="admin-unconfigured-title">Painel indisponível neste ambiente</h1>
            <p className="state-lead">
              A variável de ambiente <code>ADMIN_PASSWORD</code> não está configurada. Defina uma
              senha forte no ambiente do projeto (veja o arquivo <code>.env.example</code>) e
              publique novamente para habilitar o acesso administrativo.
            </p>
            <ul className="admin-config-list">
              <li>
                <strong>Senha do painel:</strong> configure <code>ADMIN_PASSWORD</code>; de forma
                opcional, <code>ADMIN_SESSION_SECRET</code> para uma chave separada de sessão.
              </li>
              <li>
                <strong>Persistência online:</strong> configure <code>SUPABASE_URL</code> e{" "}
                <code>SUPABASE_SERVICE_ROLE_KEY</code> e aplique{" "}
                <code>supabase/migrations/001_recruitment.sql</code> no Supabase.
              </li>
              <li>
                <strong>Modo local (opcional):</strong> o portal grava no Supabase. A pasta{" "}
                <code>.data/</code> só é usada se <code>ALLOW_LOCAL_STORAGE=true</code> for definido
                explicitamente (não recomendado).
              </li>
            </ul>
          </section>
        ) : null}

        {session && session.configured && !session.authenticated ? (
          <div className="admin-login-wrap">
            <section className="panel admin-login-card" aria-labelledby="admin-login-title">
              <div className="admin-login-brand">
                <span className="brand-mark">
                  <img src="/logo-rh.jpg" alt="" />
                </span>
                <div>
                  <strong>Portal RH</strong>
                  <span>Gestão de recrutamento</span>
                </div>
              </div>
              <p className="page-kicker">Acesso restrito</p>
              <h1 id="admin-login-title">Painel administrativo</h1>
              <p className="admin-login-lead">
                Entre com a senha administrativa para analisar inscrições, liberar avaliações,
                aprovar candidatos e acompanhar cada etapa do processo seletivo.
              </p>

              {loginError ? (
                <p className="notice error" role="alert">
                  {loginError}
                </p>
              ) : null}

              <form onSubmit={handleLogin} noValidate>
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  value="admin"
                  readOnly
                  hidden
                />
                <div className="field">
                  <label htmlFor="admin-password">Senha do painel</label>
                  <div className="password-field">
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      autoFocus
                      value={password}
                      onChange={(event) => {
                        setPassword(event.currentTarget.value);
                        if (loginError) setLoginError("");
                      }}
                      placeholder="Digite a senha administrativa"
                      aria-invalid={Boolean(loginError)}
                      aria-describedby={loginError ? "admin-login-error" : undefined}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    >
                      {showPassword ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                  {loginError ? (
                    <p id="admin-login-error" className="error">
                      {loginError}
                    </p>
                  ) : null}
                </div>
                <button
                  type="submit"
                  className="button button-primary button-block"
                  disabled={loggingIn}
                >
                  {loggingIn ? "Entrando…" : "Entrar no painel"}
                </button>
              </form>

              <p className="admin-login-note">
                Sessão protegida por cookie HttpOnly com validade de {session.sessionHours} horas.
                Após 8 tentativas incorretas, o acesso é bloqueado temporariamente por 10 minutos.
                Este painel não é exibido nos mecanismos de busca.
              </p>
            </section>
          </div>
        ) : null}

        {session?.authenticated ? (
          <>
            <header className="admin-intro">
              <div>
                <p className="page-kicker">Recrutamento e seleção</p>
                <h1>Candidaturas</h1>
                <p className="page-lead">
                  Acompanhe o fluxo <strong>Inscrição → Avaliação → Aprovação → Admissão</strong>.
                  Abra cada candidatura para analisar currículo, respostas e documentos, aprovar,
                  reprovar ou reabrir etapas e enviar os links ao candidato.
                </p>
              </div>
              <div className="admin-intro-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => void handleCopyRegistrationLink()}
                >
                  Copiar link de inscrição
                </button>
                <a
                  href="/inscricao"
                  className="button button-secondary"
                  target="_blank"
                  rel="noreferrer"
                >
                  Ver página de inscrição
                </a>
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => void loadApplications()}
                  disabled={listLoading}
                >
                  {listLoading ? "Atualizando…" : "Atualizar lista"}
                </button>
                {copyNotice ? (
                  <span className="admin-copy-status" role="status">
                    {copyNotice}
                  </span>
                ) : null}
              </div>
            </header>

            {session.storage !== "supabase" ? (
              <p
                className={`notice ${session.storage === "local" ? "warning" : "error"} admin-notice`}
                role="status"
              >
                {session.storage === "local"
                  ? "Modo local: este painel mostra apenas as candidaturas salvas nesta máquina, na pasta .data/ (veja o selo “Armazenamento local” no topo). Candidaturas feitas no site publicado ficam no armazenamento do ambiente publicado e não aparecem aqui. A lista é atualizada automaticamente."
                  : session.storageReason ||
                    "O armazenamento online não está configurado. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY para receber candidaturas neste ambiente."}
              </p>
            ) : null}

            <div className="admin-metrics" aria-label="Resumo das candidaturas">
              {METRIC_DEFS.map((metric) => {
                const active = statusFilter === metric.filter;
                return (
                  <button
                    key={metric.filter}
                    type="button"
                    className={`admin-metric${metric.tone ? ` metric-${metric.tone}` : ""}${active ? " is-active" : ""}`}
                    onClick={() => setStatusFilter(metric.filter)}
                    aria-pressed={active}
                  >
                    <span className="metric-label">{metric.label}</span>
                    <strong className="metric-value">{counts[metric.filter]}</strong>
                    <span className="metric-note">{metric.note}</span>
                  </button>
                );
              })}
            </div>

            <section className="admin-toolbar" aria-label="Filtros e busca">
              <div className="admin-toolbar-row">
                <div className="admin-filters" role="group" aria-label="Filtrar por status">
                  {FILTER_ORDER.map((filter) => {
                    const active = statusFilter === filter;
                    return (
                      <button
                        key={filter}
                        type="button"
                        className={`filter-chip${active ? " is-active" : ""}`}
                        onClick={() => setStatusFilter(filter)}
                        aria-pressed={active}
                      >
                        <span>{STATUS_FILTER_LABELS[filter]}</span>
                        <span className="chip-count">{counts[filter]}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="admin-search">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.currentTarget.value)}
                    placeholder="Buscar por nome, e-mail, protocolo ou vaga"
                    aria-label="Buscar candidaturas"
                  />
                </div>
              </div>
            </section>

            {listError ? (
              <div className="notice error admin-notice" role="alert">
                <p>{listError}</p>
                <button
                  type="button"
                  className="button button-secondary admin-small-button"
                  onClick={() => void loadApplications()}
                  disabled={listLoading}
                >
                  Tentar novamente
                </button>
              </div>
            ) : null}

            <section className="admin-list" aria-labelledby="admin-list-title">
              <div className="admin-list-head">
                <div>
                  <h2 id="admin-list-title">Candidaturas recebidas</h2>
                  <p>
                    {listLoading && !hasApplications
                      ? "Carregando candidaturas…"
                      : `${filteredApplications.length} de ${applications.length} candidatura(s) exibida(s)`}
                    {statusFilter !== "todas" ? ` · Filtro: ${STATUS_FILTER_LABELS[statusFilter]}` : ""}
                  </p>
                </div>
                {filtersActive ? (
                  <button
                    type="button"
                    className="button button-ghost admin-small-button"
                    onClick={() => {
                      setStatusFilter("todas");
                      setSearch("");
                    }}
                  >
                    Limpar filtros
                  </button>
                ) : null}
              </div>

              {!hasApplications && listLoading ? (
                <div className="panel admin-empty" role="status">
                  <p>Carregando candidaturas…</p>
                </div>
              ) : null}

              {!hasApplications && !listLoading && !listError ? (
                <div className="panel admin-empty">
                  <div className="admin-empty-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
                      <circle cx="9.5" cy="7" r="4" />
                      <path d="M19 8v6M16 11h6" />
                    </svg>
                  </div>
                  <h2>Nenhuma candidatura recebida ainda</h2>
                  <p>
                    Compartilhe o link da página de inscrição com os candidatos. Assim que alguém
                    enviar uma inscrição, ela aparecerá aqui para análise do RH.
                  </p>
                  <div className="state-actions">
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => void handleCopyRegistrationLink()}
                    >
                      Copiar link de inscrição
                    </button>
                    <a
                      href="/inscricao"
                      className="button button-secondary"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Abrir página de inscrição
                    </a>
                  </div>
                  {copyNotice ? (
                    <p className="admin-copy-status" role="status">
                      {copyNotice}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {hasApplications && filteredApplications.length === 0 ? (
                <div className="panel admin-empty">
                  <h2>Nenhuma candidatura encontrada</h2>
                  <p>
                    Não há candidaturas que correspondam aos filtros atuais. Ajuste a busca ou
                    exiba todas as candidaturas.
                  </p>
                  <div className="state-actions">
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => {
                        setStatusFilter("todas");
                        setSearch("");
                      }}
                    >
                      Limpar filtros
                    </button>
                  </div>
                </div>
              ) : null}

              {filteredApplications.length > 0 ? (
                <div className="panel admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th scope="col">Candidato(a)</th>
                        <th scope="col">Vaga de interesse</th>
                        <th scope="col">Status</th>
                        <th scope="col">Recebida em</th>
                        <th scope="col">Avaliação</th>
                        <th scope="col">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredApplications.map((application) => {
                        const meta = STATUS_META[application.status];
                        return (
                          <tr key={application.token}>
                            <td data-label="Candidato(a)">
                              <div className="admin-cell admin-candidate">
                                <strong>{application.fullName}</strong>
                                <span>{application.email}</span>
                                <small>{application.protocol}</small>
                              </div>
                            </td>
                            <td data-label="Vaga">
                              <div className="admin-cell admin-job">
                                <strong>{application.jobTitle}</strong>
                                <span>{application.areaName}</span>
                                <small>
                                  {application.cityLabel} · {application.scheduleLabel}
                                </small>
                              </div>
                            </td>
                            <td data-label="Status">
                              <div className="admin-cell admin-status-cell">
                                <span className={`status-pill tone-${meta.tone}`}>
                                  {meta.shortLabel}
                                </span>
                              </div>
                            </td>
                            <td data-label="Recebida em">
                              <div className="admin-cell admin-date">
                                <strong>{formatDateTime(application.createdAt)}</strong>
                                <small>Atualizada {formatDateTime(application.updatedAt)}</small>
                              </div>
                            </td>
                            <td data-label="Avaliação">
                              <div className="admin-cell admin-filecount">
                                <strong>
                                  {application.hasAssessment
                                    ? "Avaliação enviada"
                                    : application.status === "avaliacao_liberada"
                                      ? "Aguardando envio"
                                      : "Sem avaliação"}
                                </strong>
                                <span>
                                  {application.fileCount} arquivo(s) recebido(s)
                                </span>
                              </div>
                            </td>
                            <td data-label="Ações" className="admin-cell-action">
                              <button
                                type="button"
                                className="button button-primary"
                                onClick={() => setSelectedToken(application.token)}
                              >
                                Abrir detalhes
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                  <path d="M5 12h14M13 6l6 6-6 6" />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          </>
        ) : null}
      </main>

      <footer className="admin-footer">
        <div className="admin-footer-inner">
          Portal RH · Painel administrativo · Acesso restrito. Os dados pessoais e os arquivos dos
          candidatos devem ser tratados exclusivamente para fins de recrutamento e admissão,
          conforme a LGPD.
        </div>
      </footer>

      {selectedToken && session?.authenticated ? (
        <AdminApplicationDrawer
          key={selectedToken}
          token={selectedToken}
          onClose={handleCloseDrawer}
          onUpdated={handleApplicationUpdated}
          onAuthLost={handleAuthLost}
        />
      ) : null}
    </div>
  );
}
