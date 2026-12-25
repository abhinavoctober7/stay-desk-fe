import { MinusIcon, PlusIcon } from "./icons"

// Wraps any input (passed as `children`, typically a numeric TextInput)
// with -/+ step buttons on either side. Purely presentational — the step
// buttons just call `onDecrement`/`onIncrement`, so callers keep full
// control of their own value/validation/clamping logic (e.g. Create
// Booking's Adults field, which also has to run its data-loss confirm).
export default function CounterInput({ onIncrement, onDecrement, incrementDisabled = false, decrementDisabled = false, children }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onDecrement}
        disabled={decrementDisabled}
        aria-label="Decrease"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-input-bg text-tertiary transition hover:border-border-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        <MinusIcon className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">{children}</div>
      <button
        type="button"
        onClick={onIncrement}
        disabled={incrementDisabled}
        aria-label="Increase"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-input-bg text-tertiary transition hover:border-border-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </div>
  )
}
