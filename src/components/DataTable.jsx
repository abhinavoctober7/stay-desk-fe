// Shared table shell — one consistent look for every dense list in the app
// (Bookings, Rooms, Room Types): bordered container, sticky uppercase
// header, row hover, right-aligned numeric columns. Callers only supply
// `columns` (each a {key, label, align, render(row)}) and `rows`; this
// component owns every styling decision so they never drift apart again.
//
// `rowKey(row)` — stable React key per row.
// `onRowClick(row)` — optional; makes the whole row clickable (e.g. opening
// a detail modal). A column needing its own click target (like an Actions
// column of icon buttons) should stop propagation itself.
// `maxHeight` — caps the table at a scrollable height instead of letting
// the page grow unbounded; omit for a short list that never needs it.
export default function DataTable({ columns, rows, rowKey, onRowClick, maxHeight, minWidth = 480 }) {
  return (
    <div
      className="overflow-x-auto rounded-lg border border-border"
      style={maxHeight ? { maxHeight, overflowY: "auto" } : undefined}
    >
      <table className="w-full border-collapse text-sm" style={{ minWidth }}>
        <thead className={maxHeight ? "sticky top-0 z-10" : undefined}>
          <tr className="border-b border-border bg-nav-surface text-left text-xs font-medium uppercase tracking-wide text-muted">
            {columns.map((col) => (
              <th key={col.key} className={`px-4 py-2.5 ${col.align === "right" ? "text-right" : ""}`}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-border last:border-0 transition-colors hover:bg-foreground/[0.03] ${
                onRowClick ? "cursor-pointer" : ""
              }`}
            >
              {columns.map((col) => (
                <td key={col.key} className={`px-4 py-3 ${col.align === "right" ? "text-right" : ""} ${col.className ?? ""}`}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
