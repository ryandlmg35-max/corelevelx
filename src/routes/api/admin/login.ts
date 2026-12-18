import { createFileRoute } from "@tanstack/react-router";
import {
  clearLoginFailures,
  clientKey,
  createSessionCookieHeader,
  isAdminConfigured,
  loginBlockedFor,
  registerLoginFailure,
  verifyAdminPassword,
} from "@/server/admin-auth";
import { errorResponse, jsonResponse, readJsonObject } from "@/server/http";

export const Route = createFileRoute("/api/admin/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isAdminConfigured()) {
          return errorResponse(
            503,
            "Painel administrativo indisponível: configure a variável de ambiente ADMIN_PASSWORD.",
          );
        }

        const body = await readJsonObject(request);
        const password = typeof body?.password === "string" ? body.password : "";
        if (!password) {
          return errorResponse(400, "Informe a senha do painel.");
        }

        const key = clientKey(request);
        const blockedSeconds = loginBlockedFor(key);
        if (blockedSeconds > 0) {
          return errorResponse(
            429,
            `Muitas tentativas incorretas. Aguarde cerca de ${Math.max(1, Math.ceil(blockedSeconds / 60))} minuto(s) e tente novamente.`,
          );
        }

        const valid = await verifyAdminPassword(password);
        if (!valid) {
          registerLoginFailure(key);
          return errorResponse(401, "Senha incorreta. Confira e tente novamente.");
        }

        clearLoginFailures(key);
        try {
          const cookie = await createSessionCookieHeader(request);
          return jsonResponse({ authenticated: true }, 200, { "Set-Cookie": cookie });
        } catch (cause) {
          console.error("[api/admin/login] falha ao criar sessão:", cause);
          return errorResponse(500, "Não foi possível iniciar a sessão. Tente novamente.");
        }
      },
    },
  },
});
