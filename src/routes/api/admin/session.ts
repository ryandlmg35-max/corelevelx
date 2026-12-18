import { createFileRoute } from "@tanstack/react-router";
import {
  ADMIN_SESSION_TTL_SECONDS,
  isAdminAuthenticated,
  isAdminConfigured,
} from "@/server/admin-auth";
import { jsonResponse } from "@/server/http";
import { getStorageMode } from "@/server/storage-config";

export const Route = createFileRoute("/api/admin/session")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const configured = isAdminConfigured();
        const authenticated = configured ? await isAdminAuthenticated(request) : false;
        const storage = getStorageMode();
        return jsonResponse({
          configured,
          authenticated,
          storage: storage.mode,
          storageReason: storage.reason,
          sessionHours: Math.round(ADMIN_SESSION_TTL_SECONDS / 3600),
        });
      },
    },
  },
});
