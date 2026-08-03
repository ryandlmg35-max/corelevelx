/** Converte "R$1.500,00" em 1500 */
export function parseBRL(value: string): number {
  const n = Number(value.replace(/[^\d,]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
