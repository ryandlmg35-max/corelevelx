import { useSyncExternalStore } from "react";
import { TOKEN_PATTERN, type PublicApplication } from "./recruitment-types";

export const SAVED_APPLICATIONS_KEY = "portal-rh:candidaturas:v1";
const CHANGE_EVENT = "portal-rh:saved-applications-changed";
const MAX_SAVED_APPLICATIONS = 20;

export type SavedApplication = {
  token: string;
  protocol: string;
  fullName: string;
  jobTitle: string;
  areaName: string;
  cityLabel: string;
  savedAt: string;
};

export type SavedApplicationInput = {
  token: string;
  protocol?: string;
  fullName?: string;
  jobTitle?: string;
  areaName?: string;
  cityLabel?: string;
};

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(): string | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    return storage.getItem(SAVED_APPLICATIONS_KEY);
  } catch {
    return null;
  }
}

function normalizeEntry(value: unknown): SavedApplication | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const token = typeof item.token === "string" ? item.token.trim() : "";
  if (!TOKEN_PATTERN.test(token)) return null;
  return {
    token,
    protocol: typeof item.protocol === "string" ? item.protocol : "",
    fullName: typeof item.fullName === "string" ? item.fullName : "",
    jobTitle: typeof item.jobTitle === "string" ? item.jobTitle : "",
    areaName: typeof item.areaName === "string" ? item.areaName : "",
    cityLabel: typeof item.cityLabel === "string" ? item.cityLabel : "",
    savedAt:
      typeof item.savedAt === "string" && item.savedAt
        ? item.savedAt
        : new Date().toISOString(),
  };
}

function parseSaved(raw: string | null): SavedApplication[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const items: SavedApplication[] = [];
    for (const value of parsed) {
      const entry = normalizeEntry(value);
      if (!entry || seen.has(entry.token)) continue;
      seen.add(entry.token);
      items.push(entry);
    }
    return items.sort((a, b) => (a.savedAt < b.savedAt ? 1 : a.savedAt > b.savedAt ? -1 : 0));
  } catch {
    return [];
  }
}

export function readSavedApplications(): SavedApplication[] {
  return parseSaved(readRaw());
}

function notifySavedApplicationsChanged(): void {
  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(CHANGE_EVENT));
    }
  } catch {
    // ambiente sem window (SSR)
  }
}

function writeSavedApplications(items: SavedApplication[]): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      SAVED_APPLICATIONS_KEY,
      JSON.stringify(items.slice(0, MAX_SAVED_APPLICATIONS)),
    );
  } catch {
    // armazenamento indisponível (modo privado, cota etc.)
  }
  notifySavedApplicationsChanged();
}

export function saveApplication(input: SavedApplicationInput): SavedApplication | null {
  const token = typeof input.token === "string" ? input.token.trim() : "";
  if (!TOKEN_PATTERN.test(token)) return null;
  const storage = getStorage();
  if (!storage) return null;

  const current = readSavedApplications();
  const existing = current.find((item) => item.token === token);
  const saved: SavedApplication = {
    token,
    protocol: input.protocol ?? existing?.protocol ?? "",
    fullName: input.fullName ?? existing?.fullName ?? "",
    jobTitle: input.jobTitle ?? existing?.jobTitle ?? "",
    areaName: input.areaName ?? existing?.areaName ?? "",
    cityLabel: input.cityLabel ?? existing?.cityLabel ?? "",
    savedAt: existing?.savedAt ?? new Date().toISOString(),
  };
  const next = [saved, ...current.filter((item) => item.token !== token)];
  writeSavedApplications(next);
  return saved;
}

export function saveApplicationFromPublic(application: PublicApplication): void {
  saveApplication({
    token: application.token,
    protocol: application.protocol,
    fullName: application.candidate.fullName,
    jobTitle: application.interest.jobTitle,
    areaName: application.interest.areaName,
    cityLabel: application.interest.cityLabel,
  });
}

export function removeSavedApplication(token: string): void {
  const current = readSavedApplications();
  const next = current.filter((item) => item.token !== token);
  if (next.length !== current.length) writeSavedApplications(next);
}

/* --------------------------- React subscription --------------------------- */

const EMPTY_LIST: SavedApplication[] = [];
let cachedRaw: string | null | undefined;
let cachedList: SavedApplication[] = EMPTY_LIST;

function getSnapshot(): SavedApplication[] {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  cachedList = parseSaved(raw);
  return cachedList;
}

function getServerSnapshot(): SavedApplication[] {
  return EMPTY_LIST;
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

export function useSavedApplications(): SavedApplication[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
