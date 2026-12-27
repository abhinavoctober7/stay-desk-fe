import { PencilIcon } from "./icons"

// Same shape as StatusBadge (rounded-md, px-2 py-0.5, text-[11px]) — the
// edit affordance on a row (e.g. a confirmed booking in the Reservations
// list) reads as a sibling badge next to "Upcoming", not a different kind
// of control. Labeled, not icon-only, so the action is clear at a glance.
export default function EditIconButton({ onClick, label = "Edit", title, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={title ?? label}
      title={title ?? label}
      className={`inline-flex shrink-0 items-center gap-1 rounded-md bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent transition hover:bg-accent/20 ${className}`}
    >
      <PencilIcon className="h-3 w-3" />
      Edit
    </button>
  )
}
