// THEME.md §4 "Add button (dashed)" — the "+ Add X" affordance used by
// every inline add-row form (room types, rooms, tax rows).
export default function DashedAddButton({ onClick, disabled = false, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full rounded-md border border-dashed border-border-strong py-2.5 text-sm font-medium text-tertiary transition hover:border-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  )
}
