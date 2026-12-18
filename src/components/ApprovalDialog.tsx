import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";

export function ApprovalDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const href = useRouterState({ select: (state) => state.location.href });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [href]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="dialog-title"
      aria-describedby="dialog-description"
    >
      <div className="dialog-body">
        <div className="dialog-check">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            aria-hidden="true"
          >
            <path d="m5 12 4 4L19 6" />
          </svg>
        </div>
        <h2 id="dialog-title">Sua aprovação foi confirmada</h2>
        <p id="dialog-description">
          Você concluiu o processo seletivo e está autorizado(a) a seguir para a etapa de
          integração e admissão.
        </p>
        <button
          id="dialogClose"
          type="button"
          autoFocus
          onClick={() => dialogRef.current?.close()}
        >
          Entendi, continuar
        </button>
      </div>
    </dialog>
  );
}
