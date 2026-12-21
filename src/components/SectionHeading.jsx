// Title + optional meta chip, with a divider filling the remaining width.
// Shared by Form.jsx's `Section` and RoomStatus.jsx's room-type group
// headers — previously hand-rolled identically in both places.
export default function SectionHeading({ title, meta, className = "" }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <h2 className="shrink-0 whitespace-nowrap text-base font-semibold tracking-tight text-foreground">{title}</h2>
      {meta && (
        <span className="shrink-0 whitespace-nowrap rounded-full bg-nav-surface px-2.5 py-1 text-xs text-muted">{meta}</span>
      )}
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}
