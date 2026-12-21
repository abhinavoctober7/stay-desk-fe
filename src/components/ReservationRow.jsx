import StatusBadge from "./StatusBadge"
import { formatDisplayDate, nightsBetween } from "../lib/date"

// One reservation's summary row in the Reservations list (PRD.md §4.4
// "Search and filter reservations"). Clicking opens the detail modal.
// `showDates`: the Reservations list groups rows under a per-check-in-date
// heading (see Reservations.jsx), so the date range would be redundant there
// — pass `showDates={false}` to show a night count instead.
export default function ReservationRow({ reservation, onClick, showDates = true }) {
  const roomLabel = reservation.rooms
    .map((r) => r.roomId?.roomNumber ?? "—")
    .join(", ")
  const checkIn = reservation.checkInDate?.slice(0, 10)
  const checkOut = reservation.checkOutDate?.slice(0, 10)
  const nights = nightsBetween(checkIn, checkOut)

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-4 rounded-md border border-border bg-nav-surface px-4 py-3 text-left transition-colors hover:border-border-hover"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-foreground">{reservation.guestId?.name ?? "Unknown guest"}</p>
          <span className="shrink-0 font-mono text-xs text-muted">{reservation.reservationCode}</span>
        </div>
        <p className="truncate text-xs text-muted">
          Room {roomLabel} ·{" "}
          {showDates
            ? `${formatDisplayDate(checkIn)} → ${formatDisplayDate(checkOut)}`
            : `${nights} night${nights !== 1 ? "s" : ""}`}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-medium text-foreground">₹{reservation.pricing.totalAmount.toLocaleString("en-IN")}</p>
        {reservation.balanceDue > 0 && reservation.status !== "cancelled" && (
          <p className="text-xs text-warning">₹{reservation.balanceDue.toLocaleString("en-IN")} due</p>
        )}
      </div>

      <StatusBadge status={reservation.status} className="shrink-0" />
    </button>
  )
}
