import EditIconButton from "./EditIconButton"
import ViewIconButton from "./ViewIconButton"
import { formatDisplayDate, nightsBetween } from "../lib/date"

// Avatar initials — first letter of up to the first two words of the
// guest's name ("Komal Tiwari" → "KT"), falling back to "?" for a missing
// guest record.
function initialsOf(name) {
  if (!name) return "?"
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("")
}

// One reservation's summary card in the Reservations list (PRD.md §4.4
// "Search and filter reservations"). Clicking the avatar or the guest/room
// column opens the detail modal. `showDates`: the Reservations list groups
// rows under a per-check-in-date heading (see Reservations.jsx), so the
// date range would be redundant there — pass `showDates={false}` to show a
// night count instead.
// `onEdit`: only shown for a `confirmed` booking (same rule cancellation
// uses) — editing rooms/dates on one that's already checked in or settled
// doesn't make sense. `onView` opens the same wizard read-only and works
// for any status. Both sit in their own row under the amount, not nested
// inside the card's own click targets, so clicking either doesn't also
// open the detail modal.
export default function ReservationRow({ reservation, onClick, onEdit, onView, showDates = true }) {
  // Grouped by room type ("Classic Room ×2, Deluxe Room ×1") rather than a
  // raw room-number list — reads better once a booking spans many rooms.
  const roomTypeCounts = new Map()
  for (const room of reservation.rooms) {
    const name = room.roomTypeId?.name ?? "Room"
    roomTypeCounts.set(name, (roomTypeCounts.get(name) ?? 0) + 1)
  }
  const roomLabel = [...roomTypeCounts.entries()].map(([name, count]) => (count > 1 ? `${name} ×${count}` : name)).join(", ")
  const checkIn = reservation.checkInDate?.slice(0, 10)
  const checkOut = reservation.checkOutDate?.slice(0, 10)
  const nights = nightsBetween(checkIn, checkOut)
  const guestName = reservation.guestId?.name ?? "Unknown guest"
  const hasDue = reservation.balanceDue > 0 && reservation.status !== "cancelled"

  return (
    <div className="flex w-full gap-3 rounded-xl border border-border-strong bg-nav-surface p-4 shadow-md shadow-black/20 transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-black/30">
      <button
        type="button"
        onClick={onClick}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
          hasDue ? "bg-warning/15 text-warning" : "bg-accent/15 text-accent"
        }`}
      >
        {initialsOf(guestName)}
      </button>

      <button type="button" onClick={onClick} className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 text-left">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-sm font-medium text-foreground">{guestName}</span>
          <span className="shrink-0 font-mono text-[11px] text-muted">{reservation.reservationCode}</span>
        </div>
        <span className="truncate text-xs text-muted">
          {roomLabel} ·{" "}
          {showDates
            ? `${formatDisplayDate(checkIn)} → ${formatDisplayDate(checkOut)}`
            : `${nights} night${nights !== 1 ? "s" : ""}`}
        </span>
      </button>

      <div className="flex shrink-0 flex-col items-end justify-between gap-1.5">
        {hasDue ? (
          <p className="text-right text-sm font-semibold leading-tight text-warning">
            ₹{reservation.balanceDue.toLocaleString("en-IN")} due
            <span className="block text-[11px] font-normal text-muted">
              of ₹{reservation.pricing.totalAmount.toLocaleString("en-IN")} total
            </span>
          </p>
        ) : (
          <p className="text-sm font-medium text-foreground">₹{reservation.pricing.totalAmount.toLocaleString("en-IN")}</p>
        )}

        <div className="flex items-center gap-1.5">
          {onEdit && reservation.status === "confirmed" && (
            <EditIconButton
              label="Edit booking"
              title="Edit booking"
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
            />
          )}
          {onView && (
            <ViewIconButton
              label="View booking"
              title="View booking"
              onClick={(e) => {
                e.stopPropagation()
                onView()
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
