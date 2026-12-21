import { TrashIcon } from "./icons"

// THEME.md §4 "Delete/icon button" — the trash-icon action used on every
// deletable row (room types, rooms, tax rows).
export default function DeleteIconButton({ onClick, label = "Remove", className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`shrink-0 rounded-md p-1.5 text-danger transition hover:bg-danger/10 ${className}`}
    >
      <TrashIcon className="h-4 w-4" />
    </button>
  )
}
