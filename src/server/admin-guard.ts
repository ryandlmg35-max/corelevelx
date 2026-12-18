import { errorResponse } from "./http";
import { isAdminAuthenticated, isAdminConfigured } from "./admin-auth";

export async function requireAdmin(request: Request): Promise<Response | null> {
  if (!isAdminConfigured()) {
    return errorResponse(503, "Painel administrativo indisponível: configure a variável ADMIN_PASSWORD.");
  }
  if (!(await isAdminAuthenticated(request))) {
    return errorResponse(401, "Sessão expirada ou não autenticada. Entre novamente com a senha do painel.");
  }
  return null;
}
