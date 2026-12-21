import Spinner from "./Spinner"

// Full-width primary (filled, coral) button. Pass icon/label as children.
// `loading` disables the button and replaces the label with just a spinner —
// pass the same in-flight flag you're already using for `disabled`.
export default function PrimaryButton({ children, className = "", loading = false, disabled = false, ...props }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {loading ? <Spinner className="h-5 w-5" /> : children}
    </button>
  )
}
