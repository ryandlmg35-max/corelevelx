type StepState = "done" | "current" | "upcoming";
type StepVariant = "approval" | "integration";

const LABELS = ["Inscrição", "Avaliação", "Aprovação", "Admissão"];

const VARIANTS: Record<
  StepVariant,
  {
    connector: string;
    badge: string;
    label: string;
    states: Record<StepState, string>;
  }
> = {
  approval: {
    connector:
      "after:top-[17px] after:left-[calc(50%_+_19px)] after:right-[calc(-50%_+_19px)] narrow:after:top-[15px] narrow:after:left-[calc(50%_+_17px)] narrow:after:right-[calc(-50%_+_17px)]",
    badge: "mb-2.5 size-9 border-2 border-solid text-[.82rem] font-extrabold narrow:size-8",
    label:
      "text-[.78rem] font-bold whitespace-nowrap narrow:text-[.68rem] narrow:whitespace-normal",
    states: {
      done: "border-brand-500 bg-brand-500 text-white",
      current:
        "border-brand-700 bg-brand-100 text-brand-800 [box-shadow:0_0_0_5px_rgba(94,184,191,.12)]",
      upcoming: "border-line bg-white text-ink-500",
    },
  },
  integration: {
    connector:
      "after:top-[15px] after:left-[calc(50%_+_17px)] after:right-[calc(-50%_+_17px)]",
    badge: "mb-2 size-8 border-none text-[.75rem] font-black",
    label: "text-[.74rem] font-extrabold narrow:text-[.66rem]",
    states: {
      done: "bg-brand-500 text-white",
      current: "bg-brand-800 text-white [box-shadow:0_0_0_5px_rgba(94,184,191,.14)]",
      upcoming: "bg-white text-ink-500",
    },
  },
};

export function ProcessSteps({
  variant = "approval",
  status = null,
  preview = false,
}: {
  variant?: StepVariant;
  status?: string | null;
  preview?: boolean;
}) {
  const currentIndex =
    preview || status === "approved" ? 3 : status === "pending" ? 1 : -1;

  const stateFor = (index: number): StepState =>
    index === currentIndex ? "current" : index < currentIndex ? "done" : "upcoming";

  const styles = VARIANTS[variant];

  const connectorColor = (state: StepState) =>
    state === "upcoming"
      ? "after:bg-line"
      : variant === "integration"
        ? "after:bg-brand-500"
        : "after:bg-[linear-gradient(90deg,var(--color-brand-500),var(--color-line))]";

  return (
    <ol
      className="m-0 grid list-none grid-cols-4 gap-0 p-0"
      aria-label="Etapas do processo seletivo"
    >
      {LABELS.map((label, index) => {
        const state = stateFor(index);
        return (
          <li
            key={label}
            className={[
              "relative min-w-0 text-center after:absolute after:h-[2px] after:content-[''] last:after:hidden",
              styles.connector,
              connectorColor(state),
            ].join(" ")}
            aria-current={!preview && state === "current" ? "step" : undefined}
          >
            <span
              className={[
                "step-number relative z-[1] mx-auto grid place-items-center rounded-[50%]",
                styles.badge,
                styles.states[state],
              ].join(" ")}
              aria-hidden="true"
            >
              {state === "done" ? "✓" : index + 1}
            </span>
            <span
              className={[
                "block",
                styles.label,
                state === "current" ? "text-brand-800" : "text-ink-600",
              ].join(" ")}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
