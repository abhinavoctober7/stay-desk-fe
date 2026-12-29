// Shared pager — Previous/Next + "Page X of Y (Z total)". Used by both
// backend-paginated lists (Bookings, where `page`/`onPageChange` drive a
// server request) and client-side-paginated ones (Rooms/Room Types, where
// the caller just slices an already-fetched array) — the component itself
// doesn't care which, it only renders controls and fires the callback.
// Rendered inline in each card's header actions row (alongside search/add
// button), not as its own row — unstyled wrapper so it just drops into
// whatever flex row the caller already has. Always rendered, even with a
// single page — Previous/Next just end up disabled — for visual
// consistency regardless of row count. `total` is optional — omitted
// entirely (not "undefined total") if a caller doesn't have one handy.
export default function Pagination({ page, totalPages, total, onPageChange }) {
  return (
    <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="shrink-0 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-border-hover disabled:cursor-not-allowed disabled:opacity-40"
      >
        Previous
      </button>
      <span className="px-1 text-xs text-muted">
        Page {page} of {totalPages}
        {total != null && ` (${total} total)`}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="shrink-0 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-border-hover disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </div>
  )
}
