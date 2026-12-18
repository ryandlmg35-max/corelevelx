import { createFileRoute } from "@tanstack/react-router";
import { fetchPortalApi } from "@/lib/origin";
import { getApplication } from "@/server/recruitment-store";
import { StorageConfigError } from "@/server/storage-config";

const STATUS_MAP: Record<string, string> = {
  aprovado: "approved",
  reprovado: "closed",
};

export const Route = createFileRoute("/api/candidates/$token")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const token = String(params.token ?? "");
        if (!/^[a-f0-9]{64}$/.test(token)) {
          return Response.json(
            {
              status: 400,
              error: 400,
              messages: {
                error: "Link de candidatura inválido. Confira o endereço com o RH.",
              },
            },
            { status: 400, headers: { "Cache-Control": "no-store" } },
          );
        }

        try {
          const record = await getApplication(token);
          if (record) {
            return Response.json(
              {
                candidate: {
                  name: record.data.personal.fullName,
                  protocol: record.protocol,
                  job_title: record.data.interest.jobTitle,
                  status: STATUS_MAP[record.status] ?? "pending",
                },
              },
              { headers: { "Cache-Control": "no-store" } },
            );
          }
        } catch (cause) {
          if (!(cause instanceof StorageConfigError)) {
            console.error("[portal] falha ao consultar candidatura no armazenamento local:", cause);
          }
        }

        try {
          const response = await fetchPortalApi(`/api/candidates/${token}`);
          const body = await response.text();
          return new Response(body, {
            status: response.status,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
            },
          });
        } catch (cause) {
          console.error("[portal] falha ao consultar candidatura:", cause);
          return Response.json(
            {
              status: 502,
              error: 502,
              messages: {
                error: "Não foi possível consultar a candidatura agora. Tente novamente.",
              },
            },
            { status: 502, headers: { "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});
