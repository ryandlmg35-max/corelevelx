type StepState = "done" | "current" | "upcoming";
type StepVariant = "approval" | "integration";

const LABELS = ["Inscrição", "Avaliação", "Aprovação", "Admissão"];

export function ProcessSteps({
  variant = "approval",
  status = null,
  preview = false,
}: {
  variant?: StepVariant;
  status?: string | null;
  preview?: boolean;
}) {
  const currentIndex = preview || status === "approved" ? 3 : status === "pending" ? 1 : -1;

  const stateFor = (index: number): StepState =>
    index === currentIndex ? "current" : index < currentIndex ? "done" : "upcoming";

  return (
    <ol
      className={`process-steps process-steps-${variant}`}
      aria-label="Etapas do processo seletivo"
    >
      {LABELS.map((label, index) => {
        const state = stateFor(index);
        return (
          <li
            key={label}
            className={`process-step is-${state}`}
            aria-current={!preview && state === "current" ? "step" : undefined}
          >
            <span className="step-marker" aria-hidden="true">
              {state === "done" ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              ) : (
                index + 1
              )}
            </span>
            <span className="step-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
