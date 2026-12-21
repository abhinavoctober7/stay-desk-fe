import Spinner from "./Spinner"

// THEME.md §4 "Add button (dashed)" — the "+ Add X" affordance used by
// every inline add-row form (room types, rooms, tax rows).
export default function DashedAddButton({ onClick, disabled = false, loading = false, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border-strong py-2.5 text-sm font-medium text-tertiary transition hover:border-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? <Spinner className="h-5 w-5" /> : children}
    </button>
  )
}
