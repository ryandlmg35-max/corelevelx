export const PORTAL_ORIGIN = "https://rhservicos.org";

export async function fetchPortalApi(path: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${PORTAL_ORIGIN}${path}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}
