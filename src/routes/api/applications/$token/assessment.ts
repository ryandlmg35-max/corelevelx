import { createFileRoute } from "@tanstack/react-router";
import { getJobById } from "@/lib/jobs";
import { TOKEN_PATTERN } from "@/lib/recruitment-types";
import { errorResponse, jsonResponse, safeJsonError } from "@/server/http";
import { StorageConfigError } from "@/server/storage-config";
import { InputError, validateAssessmentInput } from "@/server/validation";
import {
  saveAssessment,
  ApplicationStateError,
  getApplication,
} from "@/server/recruitment-store";
import { buildPublicApplication } from "@/server/public-view";

export const Route = createFileRoute("/api/applications/$token/assessment")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const token = String(params.token ?? "");
        if (!TOKEN_PATTERN.test(token)) {
          return errorResponse(404, "Candidatura não encontrada. Confira o link com o RH.");
        }
        try {
          const record = await getApplication(token);
          if (!record) {
            return errorResponse(404, "Candidatura não encontrada. Confira o link com o RH.");
          }
          if (record.status === "inscricao_pendente") {
            return errorResponse(
              403,
              "A avaliação ainda não foi liberada pelo RH. Aguarde a análise da sua inscrição.",
            );
          }
          if (record.status === "avaliacao_enviada" || record.status === "aprovado") {
            return errorResponse(409, "Sua avaliação já foi enviada e está registrada.");
          }
          if (record.status !== "avaliacao_liberada") {
            return errorResponse(
              409,
              "Esta candidatura não está mais na etapa de avaliação. Consulte a página de acompanhamento.",
            );
          }

          const contentType = (request.headers.get("content-type") || "").toLowerCase();
          if (!contentType.includes("multipart/form-data")) {
            return errorResponse(
              415,
              "Envie a avaliação com as respostas e os arquivos anexados (multipart/form-data).",
            );
          }

          let form: FormData;
          try {
            form = await request.formData();
          } catch {
            return errorResponse(400, "Não foi possível ler os dados enviados. Tente novamente.");
          }

          const job = getJobById(record.data.interest.jobId);
          if (!job) {
            console.error("[api/assessment] vaga não encontrada no catálogo:", record.data.interest.jobId);
            return errorResponse(
              500,
              "Não foi possível identificar a vaga desta candidatura. Fale com o RH.",
            );
          }

          const previousDocuments = record.data.assessment?.documents ?? [];
          const input = validateAssessmentInput(form, job, previousDocuments);
          const updated = await saveAssessment(
            token,
            input.answers,
            input.uploads,
            input.documentOrder,
          );
          if (!updated) {
            return errorResponse(404, "Candidatura não encontrada. Confira o link com o RH.");
          }
          return jsonResponse({ application: buildPublicApplication(updated) });
        } catch (cause) {
          if (cause instanceof InputError || cause instanceof ApplicationStateError) {
            return errorResponse(cause.status, cause.message);
          }
          if (cause instanceof StorageConfigError) {
            console.error("[api/assessment] armazenamento indisponível:", cause);
            return errorResponse(
              503,
              "Não foi possível enviar a avaliação agora. Tente novamente em alguns instantes.",
            );
          }
          if (cause instanceof Error && cause.name === "StoreError") {
            console.error("[api/assessment] erro de armazenamento:", cause);
            return errorResponse(
              500,
              "Não foi possível salvar a avaliação agora. Tente novamente em alguns instantes.",
            );
          }
          const known = safeJsonError(cause);
          if (known) return errorResponse(known.status, known.message);
          console.error("[api/assessment] erro ao enviar avaliação:", cause);
          return errorResponse(
            500,
            "Não foi possível enviar a avaliação agora. Tente novamente em alguns instantes.",
          );
        }
      },
    },
  },
});
