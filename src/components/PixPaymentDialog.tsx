import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import QRCode from "qrcode";
import { formatBRL } from "@/lib/format";
import {
  PIX_KEY,
  PIX_MERCHANT_CITY,
  PIX_MERCHANT_NAME,
  buildPixPayload,
  formatPixKey,
  normalizePixAmount,
} from "@/lib/pix";

export function PixPaymentDialog({
  open,
  onClose,
  amount,
}: {
  open: boolean;
  onClose: () => void;
  amount: unknown;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");

  const pixAmount = normalizePixAmount(amount);
  const amountLabel = formatBRL(pixAmount);
  const payload = useMemo(
    () =>
      buildPixPayload({
        key: PIX_KEY,
        merchantName: PIX_MERCHANT_NAME,
        merchantCity: PIX_MERCHANT_CITY,
        amount: pixAmount,
      }),
    [pixAmount],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setQrError("");

    QRCode.toDataURL(payload, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 360,
      color: { dark: "#10272c", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (!active) return;
        setQrDataUrl("");
        setQrError("Não foi possível gerar o QR Code. Use o código Pix abaixo.");
      });

    return () => {
      active = false;
    };
  }, [open, payload]);

  useEffect(() => {
    if (open) {
      setCopied(false);
      setCopyMessage("");
    }
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, [open]);

  function copyWithSelection(): boolean {
    const code = codeRef.current;
    if (!code) return false;
    code.focus();
    code.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    }
  }

  async function copyCode() {
    if (copyTimer.current) clearTimeout(copyTimer.current);
    let copiedOk = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }
    if (!copiedOk) copiedOk = copyWithSelection();

    if (copiedOk) {
      setCopied(true);
      setCopyMessage("Código Pix copiado!");
      copyTimer.current = setTimeout(() => {
        setCopied(false);
        setCopyMessage("");
      }, 2500);
    } else {
      setCopied(false);
      setCopyMessage(
        "Não foi possível copiar automaticamente. Selecione o código e copie manualmente.",
      );
      codeRef.current?.focus();
      codeRef.current?.select();
    }
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="pix-dialog"
      aria-labelledby="pix-title"
      aria-describedby="pix-description"
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <div className="pix-dialog-body">
        <div className="pix-dialog-head">
          <div>
            <p className="pix-eyebrow">Pagamento via Pix</p>
            <h2 id="pix-title">Taxa de exame toxicológico</h2>
          </div>
          <button
            type="button"
            className="pix-close"
            aria-label="Fechar pagamento Pix"
            onClick={onClose}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <p id="pix-description" className="pix-description">
          Escaneie o QR Code no app do seu banco ou use o Pix copia e cola. Confira os dados do
          recebedor antes de confirmar.
        </p>

        <div className="pix-summary" aria-label="Resumo do pagamento">
          <div className="pix-summary-item">
            <span>Valor</span>
            <strong>{amountLabel}</strong>
          </div>
          <div className="pix-summary-item">
            <span>Forma de pagamento</span>
            <strong>Pix</strong>
          </div>
          <div className="pix-summary-item">
            <span>Recebedor</span>
            <strong>{PIX_MERCHANT_NAME}</strong>
          </div>
          <div className="pix-summary-item">
            <span>Chave Pix (CPF)</span>
            <strong>{formatPixKey(PIX_KEY)}</strong>
          </div>
        </div>

        <div className="pix-qr-layout">
          <div className="pix-qr-wrap">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={`QR Code Pix de ${amountLabel}`} />
            ) : (
              <span className="pix-qr-placeholder">
                {qrError || "Gerando QR Code…"}
              </span>
            )}
          </div>
          <div className="pix-instructions">
            <h3>Como pagar</h3>
            <ol>
              <li>Abra o app do seu banco e escolha pagar com Pix.</li>
              <li>Escaneie o QR Code ou escolha Pix copia e cola.</li>
              <li>Confira o valor e o recebedor antes de concluir.</li>
            </ol>
          </div>
        </div>

        <div className="pix-copy-section">
          <label className="pix-code-label" htmlFor="pix-code">
            Pix copia e cola
          </label>
          <textarea
            ref={codeRef}
            id="pix-code"
            className="pix-code-field"
            readOnly
            rows={3}
            value={payload}
            aria-label="Código Pix copia e cola"
            onFocus={(event) => event.currentTarget.select()}
          />
          <button
            type="button"
            className={`pix-copy-button${copied ? " copied" : ""}`}
            onClick={() => void copyCode()}
          >
            {copied ? "Código copiado!" : "Copiar código Pix"}
          </button>
          <p className="pix-copy-status" role="status" aria-live="polite">
            {copyMessage}
          </p>
        </div>

        <p className="pix-key">
          Pagamento único destinado à taxa de exame toxicológico.
        </p>
      </div>
    </dialog>
  );
}
