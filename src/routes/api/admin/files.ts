import { createFileRoute } from "@tanstack/react-router";
import { TOKEN_PATTERN } from "@/lib/recruitment-types";
import { requireAdmin } from "@/server/admin-guard";
import { errorResponse, safeJsonError } from "@/server/http";
import { readStoredFile } from "@/server/recruitment-store";

function contentDisposition(originalName: string): string {
  const asciiFallback = originalName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_")
    .trim();
  const safeFallback = asciiFallback || "arquivo";
  return `attachment; filename="${safeFallback}"; filename*=UTF-8''${encodeURIComponent(originalName)}`;
}

export const Route = createFileRoute("/api/admin/files")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requireAdmin(request);
        if (guard) return guard;

        const url = new URL(request.url);
        const token = url.searchParams.get("token") || "";
        const fileId = url.searchParams.get("fileId") || "";
        if (!TOKEN_PATTERN.test(token) || !fileId) {
          return errorResponse(400, "Parâmetros de arquivo inválidos.");
        }

        try {
          const result = await readStoredFile(token, fileId);
          if (!result) return errorResponse(404, "Arquivo não encontrado.");
          const { file, bytes } = result;
          const body = new Uint8Array(bytes).buffer;
          return new Response(body, {
            status: 200,
            headers: {
              "Content-Type": file.mimeType || "application/octet-stream",
              "Content-Length": String(bytes.byteLength),
              "Content-Disposition": contentDisposition(file.originalName),
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch (cause) {
          const known = safeJsonError(cause);
          if (known) return errorResponse(known.status, known.message);
          console.error("[api/admin/files] falha ao baixar arquivo:", cause);
          return errorResponse(500, "Não foi possível baixar o arquivo agora. Tente novamente.");
        }
      },
    },
  },
});
