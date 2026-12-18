import { createFileRoute } from "@tanstack/react-router";
import {
  TOKEN_PATTERN,
  isAdminAction,
  isRecruitmentStatus,
  type RecruitmentStatus,
} from "@/lib/recruitment-types";
import { requireAdmin } from "@/server/admin-guard";
import { errorResponse, jsonResponse, readJsonObject, safeJsonError } from "@/server/http";
import { getApplication, transitionApplication } from "@/server/recruitment-store";

export const Route = createFileRoute("/api/admin/applications/$token")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const guard = await requireAdmin(request);
        if (guard) return guard;

        const token = String(params.token ?? "");
        if (!TOKEN_PATTERN.test(token)) {
          return errorResponse(404, "Candidatura não encontrada.");
        }
        try {
          const application = await getApplication(token);
          if (!application) return errorResponse(404, "Candidatura não encontrada.");
          return jsonResponse({ application });
        } catch (cause) {
          const known = safeJsonError(cause);
          if (known) return errorResponse(known.status, known.message);
          console.error("[api/admin/applications] falha ao abrir detalhe:", cause);
          return errorResponse(500, "Não foi possível carregar a candidatura agora.");
        }
      },

      PATCH: async ({ request, params }) => {
        const guard = await requireAdmin(request);
        if (guard) return guard;

        const token = String(params.token ?? "");
        if (!TOKEN_PATTERN.test(token)) {
          return errorResponse(404, "Candidatura não encontrada.");
        }

        const body = await readJsonObject(request);
        if (!body) return errorResponse(400, "Dados da ação inválidos.");
        if (!isAdminAction(body.action)) {
          return errorResponse(400, "Ação administrativa inválida.");
        }

        const note = typeof body.note === "string" ? body.note : undefined;
        const targetStatus: RecruitmentStatus | undefined = isRecruitmentStatus(
          body.targetStatus,
        )
          ? body.targetStatus
          : undefined;

        try {
          const application = await transitionApplication(token, body.action, {
            note,
            targetStatus,
          });
          if (!application) return errorResponse(404, "Candidatura não encontrada.");
          return jsonResponse({ application });
        } catch (cause) {
          const known = safeJsonError(cause);
          if (known) return errorResponse(known.status, known.message);
          console.error("[api/admin/applications] falha ao atualizar status:", cause);
          return errorResponse(
            500,
            "Não foi possível atualizar a candidatura agora. Tente novamente.",
          );
        }
      },
    },
  },
});
