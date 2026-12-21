import { TrashIcon } from "./icons"
import Spinner from "./Spinner"

// THEME.md §4 "Delete/icon button" — the trash-icon action used on every
// deletable row (room types, rooms, tax rows). `loading` swaps the icon for
// a spinner and disables the button while its delete request is in flight.
export default function DeleteIconButton({ onClick, label = "Remove", className = "", loading = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={loading}
      className={`shrink-0 rounded-md p-1.5 text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {loading ? <Spinner className="h-4 w-4" /> : <TrashIcon className="h-4 w-4" />}
    </button>
  )
}
