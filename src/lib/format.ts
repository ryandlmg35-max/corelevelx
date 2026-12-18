export function formatBRL(value: unknown): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value) || 0);
}

export function formatFeeNotice(template: string, feeAmount: unknown): string {
  return template.replaceAll("{taxa}", formatBRL(feeAmount));
}

export function isSafeHttpUrl(value: unknown): value is string {
  try {
    return ["http:", "https:"].includes(new URL(String(value)).protocol);
  } catch {
    return false;
  }
}

export const STATUS_LABELS: Record<string, string> = {
  pending: "Em análise",
  approved: "Aprovado(a)",
  closed: "Processo encerrado",
};
