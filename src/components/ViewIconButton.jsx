import { EyeIcon } from "./icons"

// Same shape as StatusBadge's neutral/default tone — opens a row in
// read-only view (e.g. Create Booking's drawer with every field disabled),
// for a booking of any status, not just an editable one. Same labeled-badge
// shape as EditIconButton, just the neutral tone instead of accent.
export default function ViewIconButton({ onClick, label = "View", title, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={title ?? label}
      title={title ?? label}
      className={`inline-flex shrink-0 items-center gap-1 rounded-md bg-nav-surface px-2 py-0.5 text-[11px] font-medium text-tertiary transition hover:bg-foreground/10 hover:text-foreground ${className}`}
    >
      <EyeIcon className="h-3 w-3" />
      View
    </button>
  )
}
