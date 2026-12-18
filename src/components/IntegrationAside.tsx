import { useState } from "react";
import { PixPaymentDialog } from "@/components/PixPaymentDialog";
import { formatFeeNotice, isSafeHttpUrl } from "@/lib/format";
import { usePortal } from "@/lib/portal";

export function IntegrationAside() {
  const { config } = usePortal();
  const [pixOpen, setPixOpen] = useState(false);
  const showPayment = Boolean(config?.feeNotice || config?.feeAmount);
  const notice = formatFeeNotice(config?.feeNotice ?? "", config?.feeAmount);
  const contactUrl = isSafeHttpUrl(config?.contactUrl) ? config.contactUrl : null;

  return (
    <>
      <aside className="side-stack" aria-label="Orientações da integração">
        <section className="panel side-card">
          <h2>Reunião de integração</h2>
          <p>
            Reserve a data abaixo. O link deve ser enviado pelo canal oficial informado no
            processo.
          </p>
          <div className="meeting">
            <span className="meeting-label">Home office</span>
            <strong>{config?.meetingDate}</strong>
            <span>{config?.meetingNote}</span>
          </div>
        </section>

        {showPayment ? (
          <section className="notice-card" aria-label="Pagamento">
            <div
              className="warning-box"
              role="note"
              dangerouslySetInnerHTML={{ __html: notice }}
            />
            <button
              type="button"
              className="mt-3.5 inline-flex min-h-12 w-full items-center justify-center rounded-lg border-0 bg-success-500 px-4.5 py-0 text-base font-bold text-white shadow-success"
              onClick={() => setPixOpen(true)}
            >
              Pagar agora
            </button>
          </section>
        ) : null}

        {contactUrl ? (
          <section className="panel side-card">
            <h2>Precisa de ajuda?</h2>
            <p>Fale com o RH pelo canal de contato do portal.</p>
            <a
              href={contactUrl}
              className="back-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Entrar em contato
            </a>
          </section>
        ) : null}
      </aside>

      <PixPaymentDialog
        open={pixOpen}
        onClose={() => setPixOpen(false)}
        amount={config?.feeAmount}
      />
    </>
  );
}
