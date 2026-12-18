import { STEP_LABELS, type RecruitmentStatus } from "@/lib/recruitment-types";

export type FlowStepState = "done" | "current" | "upcoming" | "blocked";

export function flowStatesForStatus(
  status: RecruitmentStatus | null | undefined,
  assessmentSubmitted = false,
): FlowStepState[] {
  switch (status) {
    case "inscricao_pendente":
      return ["done", "current", "upcoming", "upcoming"];
    case "avaliacao_liberada":
      return ["done", "current", "upcoming", "upcoming"];
    case "avaliacao_enviada":
      return ["done", "done", "current", "upcoming"];
    case "aprovado":
      return ["done", "done", "done", "current"];
    case "reprovado":
      return assessmentSubmitted
        ? ["done", "done", "blocked", "upcoming"]
        : ["done", "blocked", "upcoming", "upcoming"];
    default:
      return ["current", "upcoming", "upcoming", "upcoming"];
  }
}

export function FlowSteps({
  states,
  label = "Etapas do processo seletivo",
}: {
  states: FlowStepState[];
  label?: string;
}) {
  return (
    <ol className="flow-steps" aria-label={label}>
      {STEP_LABELS.map((stepLabel, index) => {
        const state = states[index] ?? "upcoming";
        return (
          <li
            key={stepLabel}
            className={`flow-step is-${state}`}
            aria-current={state === "current" || state === "blocked" ? "step" : undefined}
          >
            <span className="flow-marker" aria-hidden="true">
              {state === "done" ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              ) : state === "blocked" ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M7 7l10 10M17 7 7 17" />
                </svg>
              ) : (
                index + 1
              )}
            </span>
            <span className="flow-label">
              {stepLabel}
              {state === "blocked" ? <span className="flow-sub">Encerrado</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
