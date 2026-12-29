// Bare icon, no label — same shape already used inline for the row-level
// "view/edit" affordance on RoomTypesCard/RoomsCard tables, pulled out here
// since a third/fourth caller (ReservationsTable's Edit + View) made the
// duplication worth centralizing. Tooltip (title/aria-label) carries the
// label instead of visible text, so several can sit side by side in a
// dense row without crowding it.
export default function PlainIconButton({ icon: Icon, label, onClick, className = "", disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`rounded-md p-1.5 text-muted transition hover:bg-foreground/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  )
}
