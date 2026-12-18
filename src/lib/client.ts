export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // tenta o fallback abaixo
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function readApiMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const data = payload as {
      message?: unknown;
      error?: unknown;
      messages?: { error?: unknown };
    };
    const message = data.messages?.error ?? data.message ?? data.error;
    if (typeof message === "string" && message.trim()) return message.trim();
  }
  return fallback;
}
