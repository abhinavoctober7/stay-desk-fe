import { CheckIcon } from "./icons"

// Numbered step indicator for a multi-step modal flow (e.g. Create Booking).
// Completed steps show a checkmark and are clickable back to via
// `onStepClick` — forward navigation is intentionally not offered here,
// since skipping ahead past an unvalidated step is the caller's job to gate.
export default function WizardSteps({ steps, current, onStepClick }) {
  return (
    <div className="mb-1 flex items-center">
      {steps.map((label, index) => {
        const stepNum = index + 1
        const isDone = stepNum < current
        const isActive = stepNum === current
        const clickable = isDone && Boolean(onStepClick)
        return (
          <div key={label} className="flex flex-1 items-center last:flex-none">
            <button
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onStepClick(stepNum)}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition ${
                isActive
                  ? "bg-accent text-white"
                  : isDone
                    ? "cursor-pointer bg-accent/20 text-accent"
                    : "bg-surface-2 text-muted"
              }`}
            >
              {isDone ? <CheckIcon className="h-3.5 w-3.5" /> : stepNum}
            </button>
            <span className={`ml-2 truncate text-xs font-medium ${isActive ? "text-foreground" : "text-muted"}`}>
              {label}
            </span>
            {stepNum < steps.length && <div className="mx-2.5 h-px flex-1 bg-border" />}
          </div>
        )
      })}
    </div>
  )
}
