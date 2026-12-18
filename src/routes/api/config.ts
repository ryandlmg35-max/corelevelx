import { createFileRoute } from "@tanstack/react-router";
import { fetchPortalApi } from "@/lib/origin";
import { DEFAULT_CONFIG, type PortalConfig } from "@/lib/portal";

export const Route = createFileRoute("/api/config")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const response = await fetchPortalApi("/api/config");
          if (!response.ok) throw new Error(`Origin respondeu ${response.status}`);
          const payload = (await response.json()) as { config?: PortalConfig };
          if (!payload?.config) throw new Error("Resposta de configuração inválida");
          return Response.json(
            { config: payload.config },
            { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
          );
        } catch (cause) {
          console.error("[portal] falha ao consultar configuração original:", cause);
          return Response.json(
            { config: DEFAULT_CONFIG },
            { headers: { "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});
