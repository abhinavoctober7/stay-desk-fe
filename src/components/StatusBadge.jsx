// Semantic status pill. See THEME.md §1 "Semantic color usage".
const TONES = {
  active: "bg-success/12 text-success",
  paid: "bg-success/12 text-success",
  pending: "bg-warning/15 text-warning",
  fee_pending: "bg-warning/15 text-warning",
  suspended: "bg-suspended/15 text-suspended",
  expired: "bg-muted/15 text-muted-2",
  inactive: "bg-muted/15 text-muted-2",
  cancelled: "bg-danger/15 text-danger",
  refunded: "bg-danger/15 text-danger",
  failed: "bg-danger/15 text-danger",
  banned: "bg-danger/15 text-danger",
  // Room housekeeping status (PRD.md §4.2): available=ready, occupied=in use,
  // dirty=needs cleaning (urgent), clean=cleaned but not yet inspected
  // (pending), maintenance=out of service.
  available: "bg-success/12 text-success",
  occupied: "bg-info/12 text-info",
  dirty: "bg-danger/15 text-danger",
  clean: "bg-warning/15 text-warning",
  maintenance: "bg-muted/15 text-muted-2",
  // Reservation status (PRD.md §4.4): confirmed=upcoming/booked,
  // checked_in=currently in-house, checked_out=completed/historical.
  confirmed: "bg-info/12 text-info",
  checked_in: "bg-success/12 text-success",
  checked_out: "bg-muted/15 text-muted-2",
  no_show: "bg-danger/15 text-danger",
}

const DEFAULT_TONE = "bg-nav-surface text-tertiary"

const LABELS = {
  fee_pending: "Fee Pending",
  confirmed: "Upcoming",
  no_show: "No Show",
}

function label(status) {
  return LABELS[status] ?? status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())
}

export default function StatusBadge({ status, className = "" }) {
  const tone = TONES[status] ?? DEFAULT_TONE
  return (
    <span className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${tone} ${className}`}>
      {label(status)}
    </span>
  )
}
