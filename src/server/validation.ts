import {
  getCityOptionsForJob,
  getJobById,
  getAreaById,
  getAssessmentForJob,
  getScheduleOptionsForJob,
  MODALITY_LABELS,
  type DocumentRequirement,
  type Job,
} from "@/lib/jobs";
import {
  MAX_ASSESSMENT_TOTAL_BYTES,
  MAX_FILE_BYTES,
  UF_OPTIONS,
  formatCpfInput,
  isValidCpf,
  onlyDigits,
  type AssessmentAnswer,
  type InterestData,
  type PersonalData,
  type StoredFile,
} from "@/lib/recruitment-types";
import { isFileLike, textValue } from "./http";

export class InputError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "InputError";
  }
}

const LGPD_VALUES = new Set(["true", "on", "1", "yes", "sim"]);
const CV_EXTENSIONS = ".pdf,.doc,.docx";
const CV_MAX = MAX_FILE_BYTES;

function normalizeSingleLine(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMultiline(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function sanitizeOriginalName(name: string): string {
  const cleaned = name
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  return cleaned || "arquivo";
}

function assertAllowedFile(file: File, accept: string, label: string): string {
  const name = sanitizeOriginalName(file.name || "");
  if (!name || name === "arquivo") {
    throw new InputError(`O arquivo de ${label} está sem nome.`);
  }
  if (file.size <= 0) {
    throw new InputError(`O arquivo de ${label} está vazio.`);
  }
  if (file.size > CV_MAX) {
    throw new InputError(`O arquivo de ${label} excede o limite de 5 MB.`);
  }
  const dot = name.lastIndexOf(".");
  const extension = dot >= 0 ? name.slice(dot).toLowerCase() : "";
  const allowed = accept
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (!extension || !allowed.includes(extension)) {
    throw new InputError(
      `Formato inválido para ${label}. Envie um arquivo nos formatos ${accept.replaceAll(",", ", ")}.`,
    );
  }
  return name;
}

function formatCpfForStorage(digits: string): string {
  return formatCpfInput(digits);
}

function parseBirthDate(value: string): { iso: string; age: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new InputError("Informe uma data de nascimento válida.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new InputError("Informe uma data de nascimento válida.");
  }

  const now = new Date();
  let age = now.getUTCFullYear() - year;
  const hasHadBirthday =
    now.getUTCMonth() > month - 1 ||
    (now.getUTCMonth() === month - 1 && now.getUTCDate() >= day);
  if (!hasHadBirthday) age -= 1;

  if (age < 16) {
    throw new InputError("É necessário ter pelo menos 16 anos para se inscrever nas vagas.");
  }
  if (age > 90) {
    throw new InputError("Confira a data de nascimento informada.");
  }
  return { iso: `${match[1]}-${match[2]}-${match[3]}`, age };
}

export type ApplicationInput = {
  personal: PersonalData;
  interest: InterestData;
  summary: string;
  lgpdAcceptedAt: string;
  curriculum: File;
};

export function parseApplicationInput(form: FormData): ApplicationInput {
  const fullName = normalizeSingleLine(textValue(form, "fullName"));
  if (fullName.length < 5 || fullName.split(" ").length < 2) {
    throw new InputError("Informe seu nome completo (nome e sobrenome).");
  }
  if (fullName.length > 150) {
    throw new InputError("O nome informado é muito longo.");
  }

  const cpfDigits = onlyDigits(textValue(form, "cpf"));
  if (!isValidCpf(cpfDigits)) {
    throw new InputError("CPF inválido. Confira os números informados.");
  }

  const birth = parseBirthDate(textValue(form, "birthDate").trim());

  const email = normalizeSingleLine(textValue(form, "email")).toLowerCase();
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    throw new InputError("Informe um e-mail válido.");
  }

  const phoneDigits = onlyDigits(textValue(form, "phone"));
  const ddd = Number(phoneDigits.slice(0, 2));
  if (phoneDigits.length < 10 || phoneDigits.length > 11 || ddd < 11 || ddd > 99) {
    throw new InputError("Informe um telefone válido com DDD.");
  }

  const residenceCity = normalizeSingleLine(textValue(form, "residenceCity"));
  if (residenceCity.length < 2 || residenceCity.length > 100) {
    throw new InputError("Informe a cidade onde você mora.");
  }

  const residenceState = normalizeSingleLine(textValue(form, "residenceState")).toUpperCase();
  if (!(UF_OPTIONS as readonly string[]).includes(residenceState)) {
    throw new InputError("Selecione o estado (UF) onde você mora.");
  }

  const areaId = normalizeSingleLine(textValue(form, "areaId"));
  const area = getAreaById(areaId);
  if (!area) throw new InputError("Selecione a área de interesse.");

  const jobId = normalizeSingleLine(textValue(form, "jobId"));
  const job = getJobById(jobId);
  if (!job || job.areaId !== area.id) {
    throw new InputError("Selecione uma vaga válida para a área escolhida.");
  }

  const cityId = normalizeSingleLine(textValue(form, "cityId"));
  const city = getCityOptionsForJob(job).find((option) => option.id === cityId);
  if (!city) throw new InputError("Selecione a cidade de atuação.");

  const scheduleId = normalizeSingleLine(textValue(form, "scheduleId"));
  const schedule = getScheduleOptionsForJob(job).find((option) => option.id === scheduleId);
  if (!schedule) throw new InputError("Selecione uma disponibilidade de horário válida para a vaga.");

  const summaryRaw = textValue(form, "summary");
  if (summaryRaw.length > 6000) throw new InputError("O resumo profissional é muito longo.");
  const summary = normalizeMultiline(summaryRaw);
  if (summary.length > 1200) {
    throw new InputError("O resumo profissional deve ter no máximo 1.200 caracteres.");
  }

  if (!LGPD_VALUES.has(textValue(form, "lgpd").trim().toLowerCase())) {
    throw new InputError("É necessário autorizar o tratamento dos dados para enviar a inscrição.");
  }

  const curriculumValue = form.get("curriculum");
  if (!isFileLike(curriculumValue) || curriculumValue.size === 0) {
    throw new InputError("Anexe seu currículo em PDF, DOC ou DOCX.");
  }
  assertAllowedFile(curriculumValue, CV_EXTENSIONS, "currículo");

  const personal: PersonalData = {
    fullName,
    cpf: formatCpfForStorage(cpfDigits),
    birthDate: birth.iso,
    email,
    phone: phoneDigits,
    residenceCity,
    residenceState,
  };

  const interest: InterestData = {
    areaId: area.id,
    areaName: area.name,
    jobId: job.id,
    jobTitle: job.title,
    cityId: city.id,
    cityLabel: city.label,
    scheduleId: schedule.id,
    scheduleLabel: schedule.label,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    modality: MODALITY_LABELS[job.cityMode],
  };

  return {
    personal,
    interest,
    summary,
    lgpdAcceptedAt: new Date().toISOString(),
    curriculum: curriculumValue,
  };
}

export type AssessmentUpload = {
  file: File;
  label: string;
  requirementId: string;
};

export type AssessmentInput = {
  answers: AssessmentAnswer[];
  uploads: AssessmentUpload[];
  documentOrder: string[];
};

function shortLabel(label: string): string {
  return label.length > 95 ? `${label.slice(0, 92)}…` : label;
}

export function validateAssessmentInput(
  form: FormData,
  job: Job,
  previousDocuments: StoredFile[],
): AssessmentInput {
  const definition = getAssessmentForJob(job);
  const answers: AssessmentAnswer[] = [];

  for (const question of definition.questions) {
    const raw = textValue(form, `answer_${question.id}`);
    if (raw.length > 8000) {
      throw new InputError(`A resposta para “${shortLabel(question.label)}” é muito longa.`);
    }
    const answer =
      question.type === "long" ? normalizeMultiline(raw) : normalizeSingleLine(raw);

    if (!answer) {
      if (question.required) {
        throw new InputError(
          `Responda à pergunta obrigatória: “${shortLabel(question.label)}”.`,
        );
      }
      continue;
    }
    if (answer.length > question.maxLength) {
      throw new InputError(
        `A resposta para “${shortLabel(question.label)}” excede o limite de ${question.maxLength} caracteres.`,
      );
    }
    if (question.minLength && answer.length < question.minLength) {
      throw new InputError(
        `A resposta para “${shortLabel(question.label)}” precisa ter pelo menos ${question.minLength} caracteres.`,
      );
    }
    if (question.type === "select" && (!question.options || !question.options.includes(answer))) {
      throw new InputError(`Selecione uma opção válida para: “${shortLabel(question.label)}”.`);
    }
    answers.push({
      questionId: question.id,
      question: question.label,
      section: question.section,
      answer,
    });
  }

  const requirements = definition.documents;
  const requested = new Map<string, DocumentRequirement>(
    requirements.map((requirement) => [`doc_${requirement.id}`, requirement]),
  );

  for (const [key, value] of form.entries()) {
    if (!key.startsWith("doc_")) continue;
    if (isFileLike(value) && value.size > 0 && !requested.has(key)) {
      throw new InputError(
        "Um dos arquivos enviados não corresponde a um documento solicitado para esta vaga.",
      );
    }
  }

  const uploads: AssessmentUpload[] = [];
  let totalBytes = 0;

  for (const requirement of requirements) {
    const value = form.get(`doc_${requirement.id}`);
    const existing = previousDocuments.find((doc) => doc.requirementId === requirement.id);
    if (isFileLike(value) && value.size > 0) {
      assertAllowedFile(value, requirement.accept, requirement.label);
      totalBytes += value.size;
      if (totalBytes > MAX_ASSESSMENT_TOTAL_BYTES) {
        throw new InputError("O tamanho total dos documentos enviados excede o limite de 25 MB.");
      }
      uploads.push({
        file: value,
        label: requirement.label,
        requirementId: requirement.id,
      });
    } else if (requirement.required && !existing) {
      throw new InputError(`Anexe o documento obrigatório: “${requirement.label}”.`);
    }
  }

  return {
    answers,
    uploads,
    documentOrder: requirements.map((requirement) => requirement.id),
  };
}
