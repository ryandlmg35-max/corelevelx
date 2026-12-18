import { createFileRoute } from "@tanstack/react-router";
import { jsonResponse, safeJsonError, errorResponse } from "@/server/http";
import { TOKEN_PATTERN } from "@/lib/recruitment-types";
import { getApplication } from "@/server/recruitment-store";
import { buildPublicApplication } from "@/server/public-view";

export const Route = createFileRoute("/api/applications/$token/")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const token = String(params.token ?? "");
        if (!TOKEN_PATTERN.test(token)) {
          return errorResponse(404, "Candidatura não encontrada. Confira o link com o RH.");
        }
        try {
          const record = await getApplication(token);
          if (!record) {
            return errorResponse(404, "Candidatura não encontrada. Confira o link com o RH.");
          }
          return jsonResponse({ application: buildPublicApplication(record) });
        } catch (cause) {
          const known = safeJsonError(cause);
          if (known) {
            console.error("[api/applications] falha ao consultar candidatura:", cause);
            return errorResponse(known.status, "Não foi possível consultar a candidatura agora. Tente novamente.");
          }
          console.error("[api/applications] erro ao consultar candidatura:", cause);
          return errorResponse(
            500,
            "Não foi possível consultar a candidatura agora. Tente novamente em alguns instantes.",
          );
        }
      },
    },
  },
});
