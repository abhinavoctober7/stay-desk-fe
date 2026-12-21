// Full-width secondary (outlined) button. Pass icon/label as children.
export default function SecondaryButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`flex w-full items-center justify-center gap-2 rounded-lg border border-border-strong bg-transparent py-2.5 text-sm font-semibold text-button-secondary-text transition hover:bg-white/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  )
}
