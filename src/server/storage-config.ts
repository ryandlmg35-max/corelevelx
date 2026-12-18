import { getEnv, isProductionRuntime } from "./env";

export type StorageMode = "supabase" | "local" | "unconfigured";

export type StorageSettings = {
  url: string;
  key: string;
  bucket: string;
  table: string;
};

export type StorageModeInfo = {
  mode: StorageMode;
  localAllowed: boolean;
  reason: string | null;
};

export class StorageConfigError extends Error {
  readonly status = 503;
  constructor(message: string) {
    super(message);
    this.name = "StorageConfigError";
  }
}

export function readStorageSettings(): StorageSettings {
  return {
    url: getEnv("SUPABASE_URL").replace(/\/+$/, ""),
    key: getEnv("SUPABASE_SERVICE_ROLE_KEY") || getEnv("SUPABASE_SECRET_KEY"),
    bucket: getEnv("SUPABASE_RECRUITMENT_BUCKET") || getEnv("SUPABASE_STORAGE_BUCKET") || "recruitment-files",
    table: getEnv("SUPABASE_RECRUITMENT_TABLE") || "recruitment_applications",
  };
}

export function localFallbackAllowed(): boolean {
  // Em desenvolvimento (fora de produção) o modo local em .data/ é usado
  // automaticamente quando o Supabase não está configurado. Em produção o
  // fallback local fica bloqueado, a menos que ALLOW_LOCAL_STORAGE=true seja
  // definido explicitamente (não recomendado).
  return !isProductionRuntime() || getEnv("ALLOW_LOCAL_STORAGE") === "true";
}

export function getStorageMode(): StorageModeInfo {
  const settings = readStorageSettings();
  if (settings.url && settings.key) {
    return { mode: "supabase", localAllowed: false, reason: null };
  }
  if (localFallbackAllowed()) {
    return {
      mode: "local",
      localAllowed: true,
      reason: null,
    };
  }
  const reason =
    settings.url || settings.key
      ? "Configuração do Supabase incompleta. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_SECRET_KEY)."
      : "Armazenamento online não configurado. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_SECRET_KEY) para receber candidaturas neste ambiente.";
  return { mode: "unconfigured", localAllowed: false, reason };
}

export type StorageContext =
  | { mode: "local" }
  | { mode: "supabase"; settings: StorageSettings };

export function requireStorage(): StorageContext {
  const info = getStorageMode();
  if (info.mode === "supabase") {
    const settings = readStorageSettings();
    return { mode: "supabase", settings };
  }
  if (info.mode === "local") {
    return { mode: "local" };
  }
  throw new StorageConfigError(info.reason ?? "Armazenamento não configurado.");
}
