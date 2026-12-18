type EnvBag = Record<string, string | undefined>;

export function getEnv(name: string): string {
  const proc = (globalThis as { process?: { env?: EnvBag } }).process;
  const value = proc?.env?.[name];
  return typeof value === "string" ? value.trim() : "";
}

export function isProductionRuntime(): boolean {
  return getEnv("NODE_ENV") === "production";
}
