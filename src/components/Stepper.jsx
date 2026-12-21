import { CheckIcon } from "./icons"

// Horizontal step indicator — click a step to jump straight to it. Steps
// before `currentStep` render as completed (checkmark); the current one is
// filled solid; the rest are dim. Reusable wherever a form is broken into
// steps (Property Settings today).
export default function Stepper({ steps, currentStep, onStepClick }) {
  return (
    <div className="mb-4 flex items-center overflow-x-auto rounded-lg border border-border bg-background px-4 py-3 sm:px-6">
      {steps.map((label, index) => {
        const isActive = index === currentStep
        const isComplete = index < currentStep
        return (
          <div key={label} className="flex min-w-0 shrink-0 items-center last:shrink">
            <button
              type="button"
              onClick={() => onStepClick(index)}
              className={`flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-sm font-medium transition ${
                isActive
                  ? "bg-accent text-white"
                  : isComplete
                    ? "text-accent hover:bg-accent/10"
                    : "text-muted hover:text-foreground"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : isComplete
                      ? "bg-accent/15 text-accent"
                      : "bg-nav-surface text-muted"
                }`}
              >
                {isComplete ? <CheckIcon className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span className="whitespace-nowrap">{label}</span>
            </button>
            {index < steps.length - 1 && <span className="mx-2 h-px w-6 shrink-0 bg-border sm:w-10" />}
          </div>
        )
      })}
    </div>
  )
}
