import { createFileRoute } from "@tanstack/react-router";
import { clearSessionCookieHeader } from "@/server/admin-auth";
import { jsonResponse } from "@/server/http";

export const Route = createFileRoute("/api/admin/logout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        return jsonResponse(
          { authenticated: false },
          200,
          { "Set-Cookie": clearSessionCookieHeader(request) },
        );
      },
    },
  },
});
