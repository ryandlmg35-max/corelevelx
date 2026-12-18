import { getAssessmentForJob, getJobById } from "@/lib/jobs";
import {
  toFileMeta,
  type ApplicationRecord,
  type PublicApplication,
} from "@/lib/recruitment-types";

const ASSESSMENT_VISIBLE_STATUSES = new Set(["avaliacao_liberada", "avaliacao_enviada", "aprovado"]);

export function buildPublicApplication(record: ApplicationRecord): PublicApplication {
  const { data, token, status } = record;
  const job = getJobById(data.interest.jobId);
  const assessmentData = data.assessment;
  const canViewAssessment = ASSESSMENT_VISIBLE_STATUSES.has(status);
  const canSubmitAssessment = status === "avaliacao_liberada";

  const form = canSubmitAssessment && job ? getAssessmentForJob(job) : null;
  const existingAnswers =
    canSubmitAssessment && assessmentData
      ? Object.fromEntries(assessmentData.answers.map((item) => [item.questionId, item.answer]))
      : null;

  const curriculumFile = data.files.find((file) => file.kind === "curriculo") ?? data.files[0];

  return {
    token,
    protocol: record.protocol,
    status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    candidate: {
      fullName: data.personal.fullName,
      residenceCity: data.personal.residenceCity,
      residenceState: data.personal.residenceState,
    },
    interest: data.interest,
    summary: data.summary,
    curriculum: curriculumFile
      ? { originalName: curriculumFile.originalName, size: curriculumFile.size }
      : null,
    assessment: {
      submitted: Boolean(assessmentData),
      submittedAt: assessmentData?.submittedAt ?? null,
      answers:
        canViewAssessment && assessmentData
          ? assessmentData.answers
          : null,
      documents:
        canViewAssessment && assessmentData
          ? assessmentData.documents.map(toFileMeta)
          : [],
      form,
      existingAnswers,
    },
    reviewNote: status === "reprovado" ? data.adminNote || "" : "",
    history: data.history.map((entry) => ({ at: entry.at, status: entry.status })),
    links: {
      tracking: `/candidatura?c=${token}`,
      assessment:
        status === "avaliacao_liberada" || status === "avaliacao_enviada" || status === "aprovado"
          ? `/avaliacao?c=${token}`
          : null,
      admission: status === "aprovado" ? `/?c=${token}` : null,
      integration: status === "aprovado" ? `/integracao?c=${token}` : null,
    },
  };
}
