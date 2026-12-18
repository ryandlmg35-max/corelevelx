import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouterState } from "@tanstack/react-router";

export type CandidateStatus = "pending" | "approved" | "closed";

export type PortalConfig = {
  portalName?: string;
  portalSubtitle?: string;
  jobTitle?: string;
  salaryMin?: number;
  salaryMax?: number;
  privacyUrl?: string;
  termsUrl?: string;
  contactUrl?: string;
  feeAmount?: number;
  feeNotice?: string;
  meetingNote?: string;
  meetingDate?: string;
  payNowUrl?: string;
};

export type Candidate = {
  name?: string | null;
  protocol?: string | null;
  job_title?: string | null;
  status?: CandidateStatus | string | null;
};

export const DEFAULT_CONFIG: PortalConfig = {
  portalName: "Portal RH",
  portalSubtitle: "Pessoas, talentos e oportunidades",
  jobTitle: "Cargo selecionado",
  salaryMin: 1813,
  salaryMax: 6983,
  privacyUrl: "",
  termsUrl: "",
  contactUrl: "",
  feeAmount: 37.9,
  feeNotice:
    '<p><strong>Atenção:</strong> Será cobrado uma taxa de <strong>R$ 38,00</strong> referente à realização do <strong>EXAME TOXICOLÓGICO</strong>.</p><p>conforme a Lei nº 14.599/2023. Esta taxa é cobrada apenas para evitar desistências após o agendamento do exame.</p><p><span style="color: rgb(192, 57, 43);"><strong>O valor será integralmente ressarcido no primeiro salário.</strong></span></p>',
  meetingNote: "Envio do link previsto para até 3 dias antes da reunião.",
  meetingDate: "22 de dezembro de 2026, às 10h",
  payNowUrl: "https://rhservicos.org/checkout",
};

type PortalContextValue = {
  config: PortalConfig | null;
  loading: boolean;
  error: string;
  reload: () => void;
  portalName: string;
};

const PortalContext = createContext<PortalContextValue | null>(null);

function readApiError(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const data = payload as {
      messages?: { error?: unknown };
      message?: unknown;
      error?: unknown;
    };
    const message = data.messages?.error ?? data.message ?? data.error;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

export function PortalProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PortalConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/config", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as {
        config?: PortalConfig;
      } | null;
      if (!response.ok || !payload?.config) {
        throw new Error(readApiError(payload, "Não foi possível carregar o portal."));
      }
      if (id !== requestId.current) return;
      setConfig(payload.config);
    } catch (cause) {
      if (id !== requestId.current) return;
      setConfig(null);
      setError(cause instanceof Error ? cause.message : "Não foi possível carregar o portal.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  const value = useMemo<PortalContextValue>(
    () => ({
      config,
      loading,
      error,
      reload: () => {
        void load();
      },
      portalName: config?.portalName || "Portal RH",
    }),
    [config, loading, error, load],
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const context = useContext(PortalContext);
  if (!context) throw new Error("usePortal precisa estar dentro de PortalProvider.");
  return context;
}

export function useCandidateToken(): string {
  return useRouterState({
    select: (state) => {
      const search = (state.location as { search?: unknown }).search;
      if (search && typeof search === "object") {
        const value = (search as Record<string, unknown>).c;
        if (typeof value === "string") return value;
      }
      return "";
    },
  });
}

export function useCandidate(token: string) {
  const preview = !token;
  const valid = /^[a-f0-9]{64}$/.test(token);
  const [state, setState] = useState<{
    candidate: Candidate | null;
    loading: boolean;
    error: string;
  }>(() => ({ candidate: null, loading: valid, error: "" }));

  useEffect(() => {
    if (!token) {
      setState({ candidate: null, loading: false, error: "" });
      return;
    }
    if (!valid) {
      setState({
        candidate: null,
        loading: false,
        error: "Link de candidatura inválido. Confira o endereço com o RH.",
      });
      return;
    }

    const controller = new AbortController();
    setState({ candidate: null, loading: true, error: "" });

    fetch(`/api/candidates/${token}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          candidate?: Candidate;
        } | null;
        if (!response.ok) {
          throw new Error(
            readApiError(payload, "Não foi possível consultar a candidatura. Tente novamente."),
          );
        }
        return payload;
      })
      .then((payload) => {
        if (controller.signal.aborted) return;
        setState({ candidate: payload?.candidate ?? null, loading: false, error: "" });
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        setState({
          candidate: null,
          loading: false,
          error:
            cause instanceof Error
              ? cause.message
              : "Não foi possível consultar a candidatura. Tente novamente.",
        });
      });

    return () => controller.abort();
  }, [token, valid]);

  return { ...state, token, preview };
}

export function useDocumentTitle(title: string) {
  const { portalName } = usePortal();
  useEffect(() => {
    document.title = `${title} | ${portalName}`;
  }, [title, portalName]);
}
