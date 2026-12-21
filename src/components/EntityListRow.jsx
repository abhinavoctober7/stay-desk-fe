import DeleteIconButton from "./DeleteIconButton"

// A single deletable row in an inline list (room types, rooms, etc.) —
// title + subtitle on the left, delete action on the right.
export default function EntityListRow({ title, subtitle, onDelete, deleteLabel, deleting = false }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border bg-nav-surface px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
      </div>
      <DeleteIconButton onClick={onDelete} label={deleteLabel} loading={deleting} />
    </div>
  )
}
