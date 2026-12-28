// Standard card shell: bordered box, optional header row, body padding.
// See THEME.md §3 "Card pattern".
export default function Card({ title, actions, children, className = "" }) {
  return (
    <div className={`rounded-lg border border-border bg-background ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-y-2 border-b border-border px-5 py-3">
          {title && <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="px-5 py-4">{children}</div>
    </div>
  )
}
