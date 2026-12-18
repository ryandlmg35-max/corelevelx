export const PIX_KEY = "71578786150";
export const PIX_MERCHANT_NAME = "PORTAL RH";
export const PIX_MERCHANT_CITY = "BRASIL";
export const PIX_DEFAULT_AMOUNT = 38;

export type PixPayloadInput = {
  key: string;
  merchantName: string;
  merchantCity: string;
  amount?: number;
  txid?: string;
};

function emvField(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

export function formatPixKey(key: string): string {
  return key.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}

export function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let index = 0; index < payload.length; index += 1) {
    crc ^= payload.charCodeAt(index) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function buildPixPayload({
  key,
  merchantName,
  merchantCity,
  amount,
  txid = "***",
}: PixPayloadInput): string {
  const merchantAccount = emvField("00", "br.gov.bcb.pix") + emvField("01", key);
  const amountField =
    amount && Number.isFinite(amount) && amount > 0
      ? emvField("54", amount.toFixed(2))
      : "";

  const payload = [
    emvField("00", "01"),
    emvField("26", merchantAccount),
    emvField("52", "0000"),
    emvField("53", "986"),
    amountField,
    emvField("58", "BR"),
    emvField("59", merchantName.trim().slice(0, 25)),
    emvField("60", merchantCity.trim().slice(0, 15)),
    emvField("62", emvField("05", txid.slice(0, 25))),
    "6304",
  ].join("");

  return `${payload}${crc16Ccitt(payload)}`;
}

export function normalizePixAmount(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return PIX_DEFAULT_AMOUNT;
  return Math.max(1, Math.round(parsed));
}

export const PIX_PAYLOAD = buildPixPayload({
  key: PIX_KEY,
  merchantName: PIX_MERCHANT_NAME,
  merchantCity: PIX_MERCHANT_CITY,
  amount: PIX_DEFAULT_AMOUNT,
});
