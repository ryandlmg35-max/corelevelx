import { getEnv } from "./env";

export const ADMIN_COOKIE_NAME = "rh_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;
const MAX_LOGIN_FAILURES = 8;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function bytesToText(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return binary;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function sessionSecret(): string {
  return getEnv("ADMIN_SESSION_SECRET") || getEnv("ADMIN_PASSWORD");
}

export function isAdminConfigured(): boolean {
  return Boolean(getEnv("ADMIN_PASSWORD"));
}

async function hmacSha256(secret: string, value: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return new Uint8Array(signature);
}

export async function verifyAdminPassword(input: string): Promise<boolean> {
  const expected = getEnv("ADMIN_PASSWORD");
  if (!expected) return false;
  const [inputHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(input)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return constantTimeEqual(new Uint8Array(inputHash), new Uint8Array(expectedHash));
}

export function isSecureRequest(request: Request): boolean {
  try {
    if (new URL(request.url).protocol === "https:") return true;
  } catch {
    // ignore invalid URLs
  }
  const forwarded = request.headers.get("x-forwarded-proto") || "";
  return forwarded.split(",").some((part) => part.trim().toLowerCase() === "https");
}

function cookieAttributes(request: Request, maxAgeSeconds: number): string {
  const parts = [
    `Path=/`,
    `HttpOnly`,
    `SameSite=Lax`,
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (maxAgeSeconds > 0) {
    parts.push(`Expires=${new Date(Date.now() + maxAgeSeconds * 1000).toUTCString()}`);
  }
  if (isSecureRequest(request)) parts.push("Secure");
  return parts.join("; ");
}

export async function createSessionCookieHeader(request: Request): Promise<string> {
  const secret = sessionSecret();
  if (!secret) throw new Error("ADMIN_PASSWORD não configurado.");
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: "admin", iat: now, exp: now + ADMIN_SESSION_TTL_SECONDS };
  const payloadPart = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await hmacSha256(secret, payloadPart);
  const value = `${payloadPart}.${toBase64Url(signature)}`;
  return `${ADMIN_COOKIE_NAME}=${value}; ${cookieAttributes(request, ADMIN_SESSION_TTL_SECONDS)}`;
}

export function clearSessionCookieHeader(request: Request): string {
  return `${ADMIN_COOKIE_NAME}=; ${cookieAttributes(request, 0)}`;
}

function readCookie(request: Request, name: string): string {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${name}=`)) continue;
    const value = trimmed.slice(name.length + 1);
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return "";
}

export async function isAdminAuthenticated(request: Request): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const secret = sessionSecret();
  if (!secret) return false;

  const raw = readCookie(request, ADMIN_COOKIE_NAME);
  if (!raw) return false;
  const [payloadPart, signaturePart] = raw.split(".");
  if (!payloadPart || !signaturePart) return false;

  const providedSignature = fromBase64Url(signaturePart);
  if (!providedSignature) return false;
  const expectedSignature = await hmacSha256(secret, payloadPart);
  if (!constantTimeEqual(providedSignature, expectedSignature)) return false;

  const payloadBytes = fromBase64Url(payloadPart);
  if (!payloadBytes) return false;
  try {
    const payload = JSON.parse(bytesToText(payloadBytes)) as {
      sub?: unknown;
      iat?: unknown;
      exp?: unknown;
    };
    const now = Math.floor(Date.now() / 1000);
    if (payload.sub !== "admin") return false;
    if (typeof payload.exp !== "number" || payload.exp <= now) return false;
    if (typeof payload.iat !== "number" || payload.iat > now + 300) return false;
    return true;
  } catch {
    return false;
  }
}

/* Rate limit simples em memória para tentativas de login */
type AttemptBucket = { count: number; resetAt: number };
const loginAttempts = new Map<string, AttemptBucket>();

export function clientKey(request: Request): string {
  const direct = request.headers.get("cf-connecting-ip") || "";
  if (direct) return direct.trim();
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const first = forwarded.split(",")[0]?.trim();
  if (first) return first;
  return "local";
}

export function loginBlockedFor(key: string): number {
  const now = Date.now();
  const bucket = loginAttempts.get(key);
  if (!bucket) return 0;
  if (bucket.resetAt <= now) {
    loginAttempts.delete(key);
    return 0;
  }
  if (bucket.count < MAX_LOGIN_FAILURES) return 0;
  return Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
}

export function registerLoginFailure(key: string): void {
  const now = Date.now();
  if (loginAttempts.size > 500) {
    for (const [mapKey, bucket] of loginAttempts) {
      if (bucket.resetAt <= now) loginAttempts.delete(mapKey);
    }
  }
  const bucket = loginAttempts.get(key);
  if (!bucket || bucket.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return;
  }
  bucket.count += 1;
}

export function clearLoginFailures(key: string): void {
  loginAttempts.delete(key);
}
