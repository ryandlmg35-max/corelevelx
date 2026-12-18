import { useState } from "react";
import { PixPaymentDialog } from "@/components/PixPaymentDialog";
import { formatBRL, formatFeeNotice, isSafeHttpUrl } from "@/lib/format";
import { PIX_KEY, formatPixKey, normalizePixAmount } from "@/lib/pix";
import { usePortal } from "@/lib/portal";

export function IntegrationAside() {
  const { config } = usePortal();
  const [pixOpen, setPixOpen] = useState(false);
  const showPayment = Boolean(config?.feeNotice || config?.feeAmount);
  const notice = formatFeeNotice(config?.feeNotice ?? "", config?.feeAmount);
  const amountLabel = formatBRL(normalizePixAmount(config?.feeAmount));
  const contactUrl = isSafeHttpUrl(config?.contactUrl) ? config.contactUrl : null;

  return (
    <>
      <aside className="side-stack" aria-label="Orientações da integração">
        <section className="panel side-card">
          <div className="card-heading">
            <span className="card-icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <rect x="3.5" y="5" width="17" height="15" rx="2" />
                <path d="M8 3v4M16 3v4M3.5 10h17" />
              </svg>
            </span>
            <h2>Reunião de integração</h2>
          </div>
          <p>
            Reserve a data abaixo. O link será enviado pelo canal oficial informado no
            processo.
          </p>
          <div className="meeting">
            <span className="meeting-label">Home office</span>
            <strong>{config?.meetingDate}</strong>
            <span>{config?.meetingNote}</span>
          </div>
        </section>

        {showPayment ? (
          <section className="payment-card" aria-label="Pagamento da taxa">
            <div className="payment-head">
              <div>
                <span className="payment-kicker">Taxa obrigatória</span>
                <h2>Exame toxicológico</h2>
              </div>
              <span className="payment-amount">{amountLabel}</span>
            </div>
            {notice ? (
              <div
                className="fee-notice"
                role="note"
                dangerouslySetInnerHTML={{ __html: notice }}
              />
            ) : null}
            <button
              type="button"
              className="button payment-button"
              onClick={() => setPixOpen(true)}
            >
              Pagar taxa via Pix
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <p className="payment-note">
              Pagamento via Pix para chave CPF <strong>{formatPixKey(PIX_KEY)}</strong>.
              Confira os dados do recebedor no app do seu banco antes de confirmar.
            </p>
          </section>
        ) : null}

        <section className="panel side-card help-card">
          <div className="card-heading">
            <span className="card-icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M9.8 9.2a2.4 2.4 0 0 1 4.6.9c0 1.7-2.4 2-2.4 3.4M12 17.2h.01" />
              </svg>
            </span>
            <h2>Orientações e dúvidas</h2>
          </div>
          <p>
            Em caso de dúvida sobre a etapa, o pagamento ou os documentos, fale com o RH pelo
            canal oficial em que você recebeu este link.
          </p>
          {contactUrl ? (
            <a
              href={contactUrl}
              className="text-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Entrar em contato
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
          ) : null}
        </section>
      </aside>

      <PixPaymentDialog
        open={pixOpen}
        onClose={() => setPixOpen(false)}
        amount={config?.feeAmount}
      />
    </>
  );
}
