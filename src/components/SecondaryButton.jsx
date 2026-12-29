import Spinner from "./Spinner"

// Full-width secondary (outlined) button. Pass icon/label as children.
// `loading` disables the button and replaces the label with just a spinner —
// pass the same in-flight flag you're already using for `disabled`.
export default function SecondaryButton({ children, className = "", loading = false, disabled = false, ...props }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`flex w-full items-center justify-center gap-2 rounded-lg border border-border-strong bg-transparent py-2.5 text-sm font-semibold text-button-secondary-text transition hover:bg-foreground/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {loading ? <Spinner className="h-5 w-5" /> : children}
    </button>
  )
}
