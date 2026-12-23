import { CheckIcon } from "./icons"

// Horizontal step tracker — display-only. Numbered circles (checkmark once
// passed) connected by a horizontal line that fills solid once that step is
// complete, label centered underneath each circle. Navigation is only via
// the page's own Back/Save & Continue buttons, not by clicking a step —
// skipping ahead would bypass that step's validation. Reusable wherever a
// form is broken into steps (Property Settings today).
export default function Stepper({ steps, currentStep }) {
  return (
    <div className="mb-4 flex items-start rounded-lg border border-border bg-background px-4 py-3 sm:px-6">
      {steps.map((label, index) => {
        const isActive = index === currentStep
        const isComplete = index < currentStep
        return (
          <div key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors ${
                  isActive || isComplete ? "border-accent bg-accent text-white" : "border-border bg-nav-surface text-muted"
                }`}
              >
                {isComplete ? <CheckIcon className="h-3 w-3" /> : index + 1}
              </span>
              <span
                className={`whitespace-nowrap text-[11px] font-medium sm:text-xs ${
                  isActive ? "text-foreground" : isComplete ? "text-muted-2" : "text-muted"
                }`}
              >
                {label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <span className={`mx-2 mb-4 h-0.5 min-w-6 flex-1 rounded-full sm:mx-4 ${isComplete ? "bg-accent" : "bg-border"}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}
