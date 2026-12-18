import { createFileRoute } from "@tanstack/react-router";
import { errorResponse, jsonResponse, safeJsonError } from "@/server/http";
import { StorageConfigError } from "@/server/storage-config";
import { InputError, parseApplicationInput } from "@/server/validation";
import { createApplication } from "@/server/recruitment-store";
import { buildPublicApplication } from "@/server/public-view";

export const Route = createFileRoute("/api/applications/")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const contentType = (request.headers.get("content-type") || "").toLowerCase();
          if (!contentType.includes("multipart/form-data")) {
            return errorResponse(
              415,
              "Envie o formulário de inscrição com os arquivos anexados (multipart/form-data).",
            );
          }

          let form: FormData;
          try {
            form = await request.formData();
          } catch {
            return errorResponse(400, "Não foi possível ler os dados enviados. Tente novamente.");
          }

          const input = parseApplicationInput(form);
          const record = await createApplication(input);
          const application = buildPublicApplication(record);

          return jsonResponse(
            {
              application,
              token: record.token,
              protocol: record.protocol,
              links: {
                tracking: `/candidatura?c=${record.token}`,
                assessment: null,
              },
            },
            201,
          );
        } catch (cause) {
          if (cause instanceof InputError || cause instanceof StorageConfigError) {
            return errorResponse(cause.status, cause.message);
          }
          const known = safeJsonError(cause);
          if (known) return errorResponse(known.status, known.message);
          console.error("[api/applications] erro ao criar inscrição:", cause);
          return errorResponse(
            500,
            "Não foi possível enviar a inscrição agora. Tente novamente em alguns instantes.",
          );
        }
      },
    },
  },
});
