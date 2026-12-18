import type { AssessmentForm } from "./jobs";

export const RECRUITMENT_STATUSES = [
  "inscricao_pendente",
  "avaliacao_liberada",
  "avaliacao_enviada",
  "aprovado",
  "reprovado",
] as const;

export type RecruitmentStatus = (typeof RECRUITMENT_STATUSES)[number];

export type StatusTone = "pending" | "info" | "review" | "success" | "danger";

export const STATUS_META: Record<
  RecruitmentStatus,
  {
    label: string;
    shortLabel: string;
    tone: StatusTone;
    description: string;
  }
> = {
  inscricao_pendente: {
    label: "Inscrição em análise",
    shortLabel: "Inscrição pendente",
    tone: "pending",
    description: "Inscrição recebida e em análise pelo RH.",
  },
  avaliacao_liberada: {
    label: "Avaliação liberada",
    shortLabel: "Avaliação liberada",
    tone: "info",
    description: "Avaliação liberada. Responda ao questionário e envie os documentos.",
  },
  avaliacao_enviada: {
    label: "Avaliação em análise",
    shortLabel: "Avaliação enviada",
    tone: "review",
    description: "Avaliação enviada. Aguardando análise do RH.",
  },
  aprovado: {
    label: "Candidatura aprovada",
    shortLabel: "Aprovado",
    tone: "success",
    description: "Candidatura aprovada. Siga para a etapa de admissão.",
  },
  reprovado: {
    label: "Processo encerrado nesta etapa",
    shortLabel: "Reprovado",
    tone: "danger",
    description: "Processo encerrado nesta etapa.",
  },
};

export function isRecruitmentStatus(value: unknown): value is RecruitmentStatus {
  return (
    typeof value === "string" &&
    (RECRUITMENT_STATUSES as readonly string[]).includes(value)
  );
}

export const ADMIN_ACTIONS = ["liberar_avaliacao", "aprovar", "reprovar", "reabrir"] as const;
export type AdminAction = (typeof ADMIN_ACTIONS)[number];

export function isAdminAction(value: unknown): value is AdminAction {
  return typeof value === "string" && (ADMIN_ACTIONS as readonly string[]).includes(value);
}

export const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_ASSESSMENT_TOTAL_BYTES = 25 * 1024 * 1024;
export const CV_ACCEPT = ".pdf,.doc,.docx";
export const DOC_ACCEPT = ".pdf,.jpg,.jpeg,.png,.doc,.docx";

export const UF_OPTIONS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export type PersonalData = {
  fullName: string;
  cpf: string;
  birthDate: string;
  email: string;
  phone: string;
  residenceCity: string;
  residenceState: string;
};

export type InterestData = {
  areaId: string;
  areaName: string;
  jobId: string;
  jobTitle: string;
  cityId: string;
  cityLabel: string;
  scheduleId: string;
  scheduleLabel: string;
  salaryMin: number;
  salaryMax: number;
  modality: string;
};

export type StoredFile = {
  id: string;
  kind: "curriculo" | "documento";
  requirementId?: string;
  label: string;
  originalName: string;
  size: number;
  mimeType: string;
  storagePath: string;
  uploadedAt: string;
};

export type AssessmentAnswer = {
  questionId: string;
  question: string;
  section: "common" | "area" | "job";
  answer: string;
};

export type AssessmentData = {
  answers: AssessmentAnswer[];
  documents: StoredFile[];
  submittedAt: string;
};

export type HistoryEntry = {
  at: string;
  status: RecruitmentStatus;
  note?: string;
};

export type ApplicationData = {
  personal: PersonalData;
  interest: InterestData;
  summary: string;
  files: StoredFile[];
  assessment?: AssessmentData;
  adminNote: string;
  history: HistoryEntry[];
  lgpdAcceptedAt: string;
};

export type ApplicationRecord = {
  token: string;
  protocol: string;
  status: RecruitmentStatus;
  createdAt: string;
  updatedAt: string;
  data: ApplicationData;
};

export type AdminApplicationSummary = {
  token: string;
  protocol: string;
  status: RecruitmentStatus;
  createdAt: string;
  updatedAt: string;
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
  areaName: string;
  cityLabel: string;
  scheduleLabel: string;
  hasAssessment: boolean;
  fileCount: number;
};

export type FileMeta = {
  id: string;
  kind: "curriculo" | "documento";
  requirementId?: string;
  label: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
};

export type PublicHistoryEntry = {
  at: string;
  status: RecruitmentStatus;
  note?: string;
};

export type PublicApplication = {
  token: string;
  protocol: string;
  status: RecruitmentStatus;
  createdAt: string;
  updatedAt: string;
  candidate: {
    fullName: string;
    residenceCity: string;
    residenceState: string;
  };
  interest: InterestData;
  summary: string;
  curriculum: { originalName: string; size: number } | null;
  assessment: {
    submitted: boolean;
    submittedAt: string | null;
    answers: AssessmentAnswer[] | null;
    documents: FileMeta[];
    form: AssessmentForm | null;
    existingAnswers: Record<string, string> | null;
  };
  reviewNote: string;
  history: PublicHistoryEntry[];
  links: {
    tracking: string;
    assessment: string | null;
    admission: string | null;
    integration: string | null;
  };
};

export function toAdminSummary(record: ApplicationRecord): AdminApplicationSummary {
  const documents = record.data.assessment?.documents?.length ?? 0;
  return {
    token: record.token,
    protocol: record.protocol,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    fullName: record.data.personal.fullName,
    email: record.data.personal.email,
    phone: record.data.personal.phone,
    jobTitle: record.data.interest.jobTitle,
    areaName: record.data.interest.areaName,
    cityLabel: record.data.interest.cityLabel,
    scheduleLabel: record.data.interest.scheduleLabel,
    hasAssessment: Boolean(record.data.assessment),
    fileCount: record.data.files.length + documents,
  };
}

export function toFileMeta(file: StoredFile): FileMeta {
  return {
    id: file.id,
    kind: file.kind,
    requirementId: file.requirementId,
    label: file.label,
    originalName: file.originalName,
    size: file.size,
    mimeType: file.mimeType,
    uploadedAt: file.uploadedAt,
  };
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(date);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} MB`;
}

export function onlyDigits(value: string): string {
  return String(value).replace(/\D/g, "");
}

export function formatCpfInput(value: string): string {
  return onlyDigits(value)
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

export function formatPhoneInput(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || "candidato(a)";
}

export function isValidCpf(value: string): boolean {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (length: number): number => {
    let sum = 0;
    for (let i = 0; i < length; i += 1) {
      sum += Number(cpf[i]) * (length + 1 - i);
    }
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

export const STEP_LABELS = ["Inscrição", "Avaliação", "Aprovação", "Admissão"] as const;
