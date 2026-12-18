import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  TOKEN_PATTERN,
  isRecruitmentStatus,
  type AdminAction,
  type ApplicationData,
  type ApplicationRecord,
  type AssessmentAnswer,
  type InterestData,
  type PersonalData,
  type RecruitmentStatus,
  type StoredFile,
} from "@/lib/recruitment-types";
import { requireStorage, type StorageSettings } from "./storage-config";
import { sanitizeOriginalName } from "./validation";

export class StoreError extends Error {
  readonly status = 500;
  constructor(message = "Não foi possível concluir a operação de armazenamento.") {
    super(message);
    this.name = "StoreError";
  }
}

export class ApplicationStateError extends Error {
  readonly status = 409;
  constructor(message: string) {
    super(message);
    this.name = "ApplicationStateError";
  }
}

class SimpleInputError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "InputError";
  }
}

type SupabaseContext = {
  mode: "supabase";
  settings: StorageSettings;
  supabase: SupabaseClient;
};

type LocalContext = { mode: "local" };
type StoreContext = SupabaseContext | LocalContext;

type ApplicationRow = {
  token: string;
  protocol: string;
  status: string;
  created_at: string;
  updated_at: string;
  data: ApplicationData | null;
};

function bytesToHex(bytes: Uint8Array): string {
  let result = "";
  for (let i = 0; i < bytes.length; i += 1) {
    result += bytes[i].toString(16).padStart(2, "0");
  }
  return result;
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

function generateToken(): string {
  return randomHex(32);
}

const PROTOCOL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateProtocol(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < bytes.length; i += 1) {
    code += PROTOCOL_ALPHABET[bytes[i] % PROTOCOL_ALPHABET.length];
  }
  return `RH-${new Date().getFullYear()}-${code}`;
}

function getContext(): StoreContext {
  const storage = requireStorage();
  if (storage.mode === "local") return { mode: "local" };
  let supabase: SupabaseClient;
  try {
    supabase = createClient(storage.settings.url, storage.settings.key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  } catch (cause) {
    console.error("[recruitment-store] configuração inválida do Supabase:", cause);
    throw new StoreError("A configuração do Supabase parece inválida. Confira SUPABASE_URL e a chave de serviço.");
  }
  return { mode: "supabase", settings: storage.settings, supabase };
}

function normalizeData(raw: ApplicationData | null | undefined): ApplicationData {
  const data = raw ?? ({} as Partial<ApplicationData>);
  return {
    personal: data.personal as PersonalData,
    interest: data.interest as InterestData,
    summary: typeof data.summary === "string" ? data.summary : "",
    files: Array.isArray(data.files) ? data.files : [],
    assessment: data.assessment,
    adminNote: typeof data.adminNote === "string" ? data.adminNote : "",
    history: Array.isArray(data.history) ? data.history : [],
    lgpdAcceptedAt: typeof data.lgpdAcceptedAt === "string" ? data.lgpdAcceptedAt : "",
  };
}

function rowToRecord(row: ApplicationRow): ApplicationRecord {
  return {
    token: row.token,
    protocol: row.protocol,
    status: isRecruitmentStatus(row.status) ? row.status : "inscricao_pendente",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    data: normalizeData(row.data),
  };
}

/* ----------------------------- Local fallback ----------------------------- */

let localQueue: Promise<unknown> = Promise.resolve();

function runLocalExclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = localQueue.then(task, task);
  localQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function localDirs() {
  const path = await import("node:path");
  const proc = (globalThis as { process?: { cwd?: () => string } }).process;
  const cwd = proc && typeof proc.cwd === "function" ? proc.cwd() : ".";
  const base = path.join(cwd, ".data");
  return {
    path,
    appsDir: path.join(base, "applications"),
    filesDir: path.join(base, "files"),
  };
}

async function readLocalRecord(token: string): Promise<ApplicationRecord | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const fs = await import("node:fs/promises");
  const { path, appsDir } = await localDirs();
  const filePath = path.join(appsDir, `${token}.json`);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as ApplicationRecord;
    if (!parsed || typeof parsed !== "object" || !TOKEN_PATTERN.test(String(parsed.token ?? ""))) {
      return null;
    }
    return { ...parsed, data: normalizeData(parsed.data) };
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException)?.code === "ENOENT") return null;
    console.error("[recruitment-store] falha ao ler candidatura local:", cause);
    return null;
  }
}

async function writeLocalRecord(record: ApplicationRecord): Promise<void> {
  const fs = await import("node:fs/promises");
  const { path, appsDir } = await localDirs();
  await fs.mkdir(appsDir, { recursive: true });
  const filePath = path.join(appsDir, `${record.token}.json`);
  const tempPath = `${filePath}.tmp-${randomHex(4)}`;
  await fs.writeFile(tempPath, JSON.stringify(record, null, 2), "utf8");
  try {
    await fs.rename(tempPath, filePath);
  } catch {
    await fs.copyFile(tempPath, filePath);
    await fs.unlink(tempPath).catch(() => undefined);
  }
}

async function listLocalRecords(): Promise<ApplicationRecord[]> {
  const fs = await import("node:fs/promises");
  const { appsDir } = await localDirs();
  let names: string[];
  try {
    names = await fs.readdir(appsDir);
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException)?.code === "ENOENT") return [];
    throw new StoreError("Não foi possível listar as candidaturas armazenadas localmente.");
  }
  const records: ApplicationRecord[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const record = await readLocalRecord(name.slice(0, -5));
    if (record) records.push(record);
  }
  records.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  return records;
}

/* --------------------------------- Storage -------------------------------- */

function isUniqueViolation(cause: unknown): boolean {
  return Boolean(
    cause &&
      typeof cause === "object" &&
      "code" in cause &&
      (cause as { code?: unknown }).code === "23505",
  );
}

type UploadInput = {
  file: File;
  label: string;
  requirementId?: string;
};

const BUCKET_FILE_SIZE_LIMIT = 10 * 1024 * 1024;

type StorageFailure = {
  status: number | undefined;
  statusCode: string;
  code: string;
  raw: string;
};

function describeStorageError(error: unknown): StorageFailure {
  const source = (error && typeof error === "object" ? error : {}) as {
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    message?: unknown;
    error?: unknown;
  };
  const status =
    typeof source.status === "number"
      ? source.status
      : Number.isFinite(Number(source.status))
        ? Number(source.status)
        : undefined;
  const statusCode = String(source.statusCode ?? "").trim();
  const code = String(source.code ?? "").trim();
  const message = typeof source.message === "string" ? source.message : "";
  const extra = typeof source.error === "string" ? source.error : "";
  return {
    status: status === 0 ? undefined : status,
    statusCode,
    code,
    raw: `${statusCode} ${status ?? ""} ${code} ${message} ${extra}`.toLowerCase(),
  };
}

function isBucketMissing(failure: StorageFailure): boolean {
  return (
    failure.raw.includes("bucket not found") ||
    failure.raw.includes("nosuchbucket") ||
    failure.raw.includes("bucket does not exist") ||
    (failure.status === 404 && failure.raw.includes("bucket"))
  );
}

function isAlreadyExists(failure: StorageFailure): boolean {
  return (
    failure.status === 409 ||
    failure.raw.includes("already exists") ||
    failure.raw.includes("resourcealreadyexists") ||
    failure.raw.includes("duplicate")
  );
}

function isPermissionFailure(failure: StorageFailure): boolean {
  return (
    failure.status === 401 ||
    failure.status === 403 ||
    failure.raw.includes("row-level security") ||
    failure.raw.includes("invalid api key") ||
    failure.raw.includes("invalid jwt") ||
    failure.raw.includes("unauthorized") ||
    failure.raw.includes("access denied") ||
    failure.raw.includes("not authorized") ||
    failure.raw.includes("permission")
  );
}

function isPayloadTooLarge(failure: StorageFailure): boolean {
  return (
    failure.status === 413 ||
    failure.raw.includes("payload too large") ||
    failure.raw.includes("maximum allowed size") ||
    failure.raw.includes("exceeded the maximum")
  );
}

function storageErrorMessage(failure: StorageFailure | null): string {
  if (!failure) {
    return "Não foi possível salvar o arquivo enviado. Tente novamente.";
  }
  if (isBucketMissing(failure)) {
    return "Não foi possível salvar o arquivo enviado: o bucket privado de arquivos ainda não existe no Supabase e não pôde ser criado automaticamente. Aplique a migration do projeto ou crie o bucket privado no painel do Supabase.";
  }
  if (isPermissionFailure(failure)) {
    return "Não foi possível salvar o arquivo enviado: o servidor não tem permissão para gravar no bucket privado. Confira SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_SECRET_KEY) e as permissões do bucket no Supabase.";
  }
  if (isPayloadTooLarge(failure)) {
    return "O arquivo enviado excede o tamanho máximo permitido pelo armazenamento.";
  }
  return "Não foi possível salvar o arquivo enviado. Tente novamente.";
}

async function createPrivateBucket(ctx: SupabaseContext): Promise<boolean> {
  try {
    const { error } = await ctx.supabase.storage.createBucket(ctx.settings.bucket, {
      public: false,
      fileSizeLimit: BUCKET_FILE_SIZE_LIMIT,
    });
    if (!error) {
      console.warn(
        `[recruitment-store] bucket privado "${ctx.settings.bucket}" ausente; criado automaticamente.`,
      );
      return true;
    }
    if (isAlreadyExists(describeStorageError(error))) return true;
    console.error("[recruitment-store] criação automática do bucket falhou:", error);
    return false;
  } catch (cause) {
    console.error("[recruitment-store] exceção ao criar o bucket:", cause);
    return false;
  }
}

async function uploadToSupabase(
  ctx: SupabaseContext,
  storagePath: string,
  bytes: Uint8Array,
  mimeType: string,
): Promise<StorageFailure | null> {
  const attempt = async () => {
    const { error } = await ctx.supabase.storage
      .from(ctx.settings.bucket)
      .upload(storagePath, bytes, { contentType: mimeType, upsert: false });
    return error;
  };

  let error = await attempt();
  if (!error) return null;

  let failure = describeStorageError(error);
  if (isBucketMissing(failure)) {
    const bucketReady = await createPrivateBucket(ctx);
    if (bucketReady) {
      error = await attempt();
      if (!error) return null;
      failure = describeStorageError(error);
    }
  }
  return failure;
}

async function uploadFileToStore(
  ctx: StoreContext,
  token: string,
  kind: "curriculo" | "documento",
  input: UploadInput,
): Promise<StoredFile> {
  const fileId = randomHex(10);
  const originalName = sanitizeOriginalName(input.file.name || "arquivo");
  const safeName = `${fileId}-${originalName.replace(/\s+/g, "_")}`;
  const storagePath = `${token}/${safeName}`;
  const bytes = new Uint8Array(await input.file.arrayBuffer());
  const mimeType = (input.file.type || "").slice(0, 120) || "application/octet-stream";

  if (ctx.mode === "local") {
    const fs = await import("node:fs/promises");
    const { path, filesDir } = await localDirs();
    const dir = path.join(filesDir, token);
    try {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, safeName), bytes);
    } catch (cause) {
      console.error("[recruitment-store] falha ao gravar arquivo local:", cause);
      throw new StoreError("Não foi possível salvar o arquivo enviado. Tente novamente.");
    }
  } else {
    const failure = await uploadToSupabase(ctx, storagePath, bytes, mimeType);
    if (failure) {
      console.error("[recruitment-store] upload para o Supabase falhou:", failure);
      throw new StoreError(storageErrorMessage(failure));
    }
  }

  return {
    id: fileId,
    kind,
    requirementId: input.requirementId,
    label: input.label,
    originalName,
    size: bytes.byteLength,
    mimeType,
    storagePath,
    uploadedAt: new Date().toISOString(),
  };
}

async function deleteUploadedFile(ctx: StoreContext, storagePath: string): Promise<void> {
  try {
    if (ctx.mode === "local") {
      const fs = await import("node:fs/promises");
      const { path, filesDir } = await localDirs();
      const target = path.resolve(filesDir, storagePath);
      const root = path.resolve(filesDir) + path.sep;
      if (target.startsWith(root)) await fs.unlink(target).catch(() => undefined);
    } else {
      const { error } = await ctx.supabase.storage
        .from(ctx.settings.bucket)
        .remove([storagePath]);
      if (error) console.warn("[recruitment-store] não foi possível remover arquivo:", error);
    }
  } catch (cause) {
    console.warn("[recruitment-store] limpeza de arquivo falhou:", cause);
  }
}

/* -------------------------------- Records --------------------------------- */

type DataFailure = {
  code: string;
  raw: string;
};

function describeDataError(error: unknown): DataFailure {
  const source = (error && typeof error === "object" ? error : {}) as {
    code?: unknown;
    status?: unknown;
    message?: unknown;
    details?: unknown;
    hint?: unknown;
  };
  return {
    code: String(source.code ?? "").trim(),
    raw: `${source.code ?? ""} ${source.status ?? ""} ${source.message ?? ""} ${source.details ?? ""} ${source.hint ?? ""}`.toLowerCase(),
  };
}

function isMissingTableFailure(failure: DataFailure, table: string): boolean {
  return (
    failure.code === "42P01" ||
    failure.code === "PGRST205" ||
    failure.raw.includes("could not find the table") ||
    failure.raw.includes("schema cache") ||
    failure.raw.includes(`relation "${table.toLowerCase()}" does not exist`) ||
    (failure.raw.includes("does not exist") && failure.raw.includes(table.toLowerCase()))
  );
}

function isDataPermissionFailure(failure: DataFailure): boolean {
  return (
    failure.code === "42501" ||
    failure.code === "PGRST301" ||
    failure.code === "PGRST302" ||
    failure.code === "PGRST303" ||
    failure.raw.includes("row-level security") ||
    failure.raw.includes("permission denied") ||
    failure.raw.includes("invalid api key") ||
    failure.raw.includes("invalid jwt") ||
    failure.raw.includes("unauthorized") ||
    failure.raw.includes("not authorized") ||
    failure.raw.includes("forbidden")
  );
}

function dataErrorMessage(
  error: unknown,
  table: string,
  action: string,
  fallback: string,
): string {
  const failure = describeDataError(error);
  if (isMissingTableFailure(failure, table)) {
    return `Não foi possível ${action}: a tabela "${table}" ainda não existe no Supabase. Aplique o arquivo supabase/migrations/001_recruitment.sql no SQL Editor do Supabase e tente novamente.`;
  }
  if (isDataPermissionFailure(failure)) {
    return `Não foi possível ${action}: o servidor não tem permissão para acessar a tabela "${table}" no Supabase. Confira a chave SUPABASE_SERVICE_ROLE_KEY (ou SUPABASE_SECRET_KEY) configurada no ambiente e tente novamente.`;
  }
  return fallback;
}

async function readRecord(ctx: StoreContext, token: string): Promise<ApplicationRecord | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  if (ctx.mode === "local") return readLocalRecord(token);

  const { data, error } = await ctx.supabase
    .from(ctx.settings.table)
    .select("*")
    .eq("token", token)
    .maybeSingle();
  if (error) {
    console.error("[recruitment-store] consulta ao Supabase falhou:", error);
    throw new StoreError(
      dataErrorMessage(
        error,
        ctx.settings.table,
        "consultar a candidatura",
        "Não foi possível consultar a candidatura. Tente novamente.",
      ),
    );
  }
  return data ? rowToRecord(data as ApplicationRow) : null;
}

async function insertRecord(ctx: StoreContext, record: ApplicationRecord): Promise<void> {
  if (ctx.mode === "local") {
    const existing = await listLocalRecords();
    if (
      existing.some(
        (item) => item.token === record.token || item.protocol === record.protocol,
      )
    ) {
      const error = new Error("Registro duplicado") as Error & { code: string };
      error.code = "23505";
      throw error;
    }
    await writeLocalRecord(record);
    return;
  }

  const { error } = await ctx.supabase.from(ctx.settings.table).insert({
    token: record.token,
    protocol: record.protocol,
    status: record.status,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
    data: record.data,
  });
  if (error) {
    if (!isUniqueViolation(error)) {
      console.error("[recruitment-store] inserção no Supabase falhou:", error);
    }
    if (isUniqueViolation(error)) throw error;
    throw new StoreError(
      dataErrorMessage(
        error,
        ctx.settings.table,
        "registrar a candidatura",
        "Não foi possível registrar a candidatura. Tente novamente.",
      ),
    );
  }
}

async function writeRecord(ctx: StoreContext, record: ApplicationRecord): Promise<void> {
  if (ctx.mode === "local") {
    await writeLocalRecord(record);
    return;
  }
  const { error } = await ctx.supabase
    .from(ctx.settings.table)
    .update({
      status: record.status,
      updated_at: record.updatedAt,
      data: record.data,
    })
    .eq("token", record.token);
  if (error) {
    console.error("[recruitment-store] atualização no Supabase falhou:", error);
    throw new StoreError(
      dataErrorMessage(
        error,
        ctx.settings.table,
        "salvar a atualização da candidatura",
        "Não foi possível salvar a atualização da candidatura. Tente novamente.",
      ),
    );
  }
}

export async function createApplication(input: {
  personal: PersonalData;
  interest: InterestData;
  summary: string;
  lgpdAcceptedAt: string;
  curriculum: File;
}): Promise<ApplicationRecord> {
  const ctx = getContext();

  const task = async (): Promise<ApplicationRecord> => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const token = generateToken();
      const protocol = generateProtocol();
      let uploaded: StoredFile | null = null;
      try {
        uploaded = await uploadFileToStore(ctx, token, "curriculo", {
          file: input.curriculum,
          label: "Currículo",
        });
        const now = new Date().toISOString();
        const record: ApplicationRecord = {
          token,
          protocol,
          status: "inscricao_pendente",
          createdAt: now,
          updatedAt: now,
          data: {
            personal: input.personal,
            interest: input.interest,
            summary: input.summary,
            files: [uploaded],
            adminNote: "",
            history: [{ at: now, status: "inscricao_pendente" }],
            lgpdAcceptedAt: input.lgpdAcceptedAt,
          },
        };
        await insertRecord(ctx, record);
        return record;
      } catch (cause) {
        if (uploaded) await deleteUploadedFile(ctx, uploaded.storagePath);
        if (isUniqueViolation(cause) && attempt < 3) continue;
        if (cause instanceof StoreError || (cause as { status?: unknown })?.status) throw cause;
        console.error("[recruitment-store] não foi possível criar a candidatura:", cause);
        throw new StoreError("Não foi possível registrar a candidatura. Tente novamente.");
      }
    }
    throw new StoreError("Não foi possível gerar um protocolo único. Tente novamente.");
  };

  return ctx.mode === "local" ? runLocalExclusive(task) : task();
}

export async function getApplication(token: string): Promise<ApplicationRecord | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const ctx = getContext();
  return readRecord(ctx, token);
}

export async function listApplications(): Promise<ApplicationRecord[]> {
  const ctx = getContext();
  if (ctx.mode === "local") return listLocalRecords();

  const { data, error } = await ctx.supabase
    .from(ctx.settings.table)
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[recruitment-store] listagem no Supabase falhou:", error);
    throw new StoreError(
      dataErrorMessage(
        error,
        ctx.settings.table,
        "carregar as candidaturas",
        "Não foi possível carregar as candidaturas. Tente novamente.",
      ),
    );
  }
  return ((data ?? []) as ApplicationRow[]).map(rowToRecord);
}

export async function saveAssessment(
  token: string,
  answers: AssessmentAnswer[],
  uploads: Array<{ file: File; label: string; requirementId: string }>,
  documentOrder: string[],
): Promise<ApplicationRecord | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const ctx = getContext();

  const task = async (): Promise<ApplicationRecord | null> => {
    const current = await readRecord(ctx, token);
    if (!current) return null;
    if (current.status !== "avaliacao_liberada") {
      throw new ApplicationStateError(
        "A avaliação não está liberada para envio neste momento. Confira o status na página de acompanhamento.",
      );
    }

    const uploadedFiles: StoredFile[] = [];
    try {
      for (const upload of uploads) {
        const stored = await uploadFileToStore(ctx, token, "documento", upload);
        uploadedFiles.push(stored);
      }

      const byRequirement = new Map<string, StoredFile>();
      for (const doc of current.data.assessment?.documents ?? []) {
        if (doc.requirementId) byRequirement.set(doc.requirementId, doc);
      }
      for (const doc of uploadedFiles) {
        if (doc.requirementId) byRequirement.set(doc.requirementId, doc);
      }
      const mergedDocuments: StoredFile[] = [];
      for (const requirementId of documentOrder) {
        const doc = byRequirement.get(requirementId);
        if (doc) mergedDocuments.push(doc);
      }

      const now = new Date().toISOString();
      const updated: ApplicationRecord = {
        ...current,
        status: "avaliacao_enviada",
        updatedAt: now,
        data: {
          ...current.data,
          assessment: {
            answers,
            documents: mergedDocuments,
            submittedAt: now,
          },
          adminNote: "",
          history: [...current.data.history, { at: now, status: "avaliacao_enviada" }],
        },
      };
      await writeRecord(ctx, updated);
      return updated;
    } catch (cause) {
      for (const stored of uploadedFiles) await deleteUploadedFile(ctx, stored.storagePath);
      throw cause;
    }
  };

  return ctx.mode === "local" ? runLocalExclusive(task) : task();
}

export type TransitionOptions = {
  note?: string;
  targetStatus?: RecruitmentStatus;
};

export async function transitionApplication(
  token: string,
  action: AdminAction,
  options: TransitionOptions = {},
): Promise<ApplicationRecord | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const ctx = getContext();

  const task = async (): Promise<ApplicationRecord | null> => {
    const current = await readRecord(ctx, token);
    if (!current) return null;

    const now = new Date().toISOString();
    const note =
      typeof options.note === "string"
        ? options.note
            .replace(/\r\n?/g, "\n")
            .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ")
            .trim()
            .slice(0, 1000)
        : "";

    let next: RecruitmentStatus = current.status;
    let adminNote = current.data.adminNote || "";
    let historyNote: string | undefined;

    if (action === "liberar_avaliacao") {
      if (current.status !== "inscricao_pendente") {
        throw new ApplicationStateError(
          "Esta inscrição já foi analisada. Use “Reabrir” para alterar a etapa da candidatura.",
        );
      }
      next = "avaliacao_liberada";
      adminNote = "";
    } else if (action === "aprovar") {
      if (current.status !== "avaliacao_enviada") {
        throw new ApplicationStateError(
          "A avaliação precisa ser enviada pelo candidato antes da aprovação final.",
        );
      }
      next = "aprovado";
      adminNote = "";
    } else if (action === "reprovar") {
      if (current.status === "aprovado" || current.status === "reprovado") {
        throw new ApplicationStateError(
          "Não é possível reprovar uma candidatura já aprovada ou reprovada. Use “Reabrir” antes.",
        );
      }
      next = "reprovado";
      adminNote = note;
      historyNote = note || undefined;
    } else if (action === "reabrir") {
      const target = options.targetStatus;
      if (
        target !== "inscricao_pendente" &&
        target !== "avaliacao_liberada" &&
        target !== "avaliacao_enviada"
      ) {
        throw new SimpleInputError(
          "Selecione uma etapa válida para reabrir a candidatura (inscrição, avaliação liberada ou avaliação enviada).",
        );
      }
      if (target === current.status) {
        throw new ApplicationStateError("A candidatura já está nesta etapa.");
      }
      next = target;
      adminNote = "";
    } else {
      throw new SimpleInputError("Ação administrativa inválida.");
    }

    const updated: ApplicationRecord = {
      ...current,
      status: next,
      updatedAt: now,
      data: {
        ...current.data,
        adminNote,
        history: [
          ...current.data.history,
          { at: now, status: next, ...(historyNote ? { note: historyNote } : {}) },
        ],
      },
    };
    await writeRecord(ctx, updated);
    return updated;
  };

  return ctx.mode === "local" ? runLocalExclusive(task) : task();
}

export async function readStoredFile(
  token: string,
  fileId: string,
): Promise<{ file: StoredFile; bytes: Uint8Array } | null> {
  if (!TOKEN_PATTERN.test(token) || !/^[a-zA-Z0-9_-]{4,80}$/.test(fileId)) return null;
  const ctx = getContext();
  const record = await readRecord(ctx, token);
  if (!record) return null;

  const candidates = [...record.data.files, ...(record.data.assessment?.documents ?? [])];
  const file = candidates.find((item) => item.id === fileId);
  if (!file) return null;

  if (ctx.mode === "local") {
    const fs = await import("node:fs/promises");
    const { path, filesDir } = await localDirs();
    const root = path.resolve(filesDir) + path.sep;
    const target = path.resolve(filesDir, file.storagePath);
    if (!target.startsWith(root)) {
      console.warn("[recruitment-store] caminho de arquivo inválido bloqueado.");
      return null;
    }
    try {
      const buffer = await fs.readFile(target);
      return { file, bytes: new Uint8Array(buffer) };
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException)?.code !== "ENOENT") {
        console.error("[recruitment-store] falha ao ler arquivo local:", cause);
      }
      return null;
    }
  }

  const { data, error } = await ctx.supabase.storage
    .from(ctx.settings.bucket)
    .download(file.storagePath);
  if (error || !data) {
    console.error("[recruitment-store] download do Supabase falhou:", error);
    return null;
  }
  return { file, bytes: new Uint8Array(await data.arrayBuffer()) };
}
