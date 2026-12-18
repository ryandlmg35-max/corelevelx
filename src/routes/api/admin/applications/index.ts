import { createFileRoute } from "@tanstack/react-router";
import { toAdminSummary } from "@/lib/recruitment-types";
import { requireAdmin } from "@/server/admin-guard";
import { errorResponse, jsonResponse, safeJsonError } from "@/server/http";
import { listApplications } from "@/server/recruitment-store";
import { getStorageMode } from "@/server/storage-config";

export const Route = createFileRoute("/api/admin/applications/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdmin(request);
        if (guard) return guard;

        try {
          const records = await listApplications();
          return jsonResponse({
            applications: records.map(toAdminSummary),
            storage: getStorageMode().mode,
            total: records.length,
          });
        } catch (cause) {
          const known = safeJsonError(cause);
          if (known) {
            console.error("[api/admin/applications] falha ao listar:", cause);
            return errorResponse(known.status, known.message);
          }
          console.error("[api/admin/applications] erro ao listar candidaturas:", cause);
          return errorResponse(
            500,
            "Não foi possível carregar as candidaturas agora. Tente novamente.",
          );
        }
      },
    },
  },
});
