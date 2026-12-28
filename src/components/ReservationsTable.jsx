import StatusBadge from "./StatusBadge"
import EditIconButton from "./EditIconButton"
import ViewIconButton from "./ViewIconButton"
import { formatDisplayDate, nightsBetween } from "../lib/date"

// Dense spreadsheet-style list — a deliberately different shape from the
// stacked-card layout it replaces, for scanning many bookings at once
// (PRD.md §4.4 "Search and filter reservations"). One <table> for every
// status tab; sorting/grouping by date is left to the column itself rather
// than a separate heading per day.
export default function ReservationsTable({ reservations, onRowClick, onEdit, onView }) {
  return (
    <div className="max-h-[560px] overflow-y-auto overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[820px] border-collapse text-sm">
        <thead className="sticky top-0 z-10">
          <tr className="border-b border-border bg-nav-surface text-left text-xs font-medium uppercase tracking-wide text-muted">
            <th className="px-4 py-2.5">Guest</th>
            <th className="px-4 py-2.5">Room</th>
            <th className="px-4 py-2.5">Dates</th>
            <th className="px-4 py-2.5 text-right">Total</th>
            <th className="px-4 py-2.5 text-right">Due</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-4 py-2.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {reservations.map((reservation) => {
            const roomTypeCounts = new Map()
            for (const room of reservation.rooms) {
              const name = room.roomTypeId?.name ?? "Room"
              roomTypeCounts.set(name, (roomTypeCounts.get(name) ?? 0) + 1)
            }
            const roomLabel = [...roomTypeCounts.entries()]
              .map(([name, count]) => (count > 1 ? `${name} ×${count}` : name))
              .join(", ")
            const checkIn = reservation.checkInDate?.slice(0, 10)
            const checkOut = reservation.checkOutDate?.slice(0, 10)
            const nights = nightsBetween(checkIn, checkOut)
            const hasDue = reservation.balanceDue > 0 && reservation.status !== "cancelled"

            return (
              <tr
                key={reservation._id}
                onClick={() => onRowClick(reservation)}
                className="cursor-pointer border-b border-border last:border-0 transition-colors hover:bg-white/[0.03]"
              >
                <td className="px-4 py-3">
                  <p className="font-medium text-foreground">{reservation.guestId?.name ?? "Unknown guest"}</p>
                  <p className="font-mono text-[11px] text-muted">{reservation.reservationCode}</p>
                </td>
                <td className="px-4 py-3 text-tertiary">
                  {roomLabel}
                  <span className="text-muted"> · {nights} night{nights !== 1 ? "s" : ""}</span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-tertiary">
                  {formatDisplayDate(checkIn)} → {formatDisplayDate(checkOut)}
                </td>
                <td className="px-4 py-3 text-right font-medium text-foreground">
                  ₹{reservation.pricing.totalAmount.toLocaleString("en-IN")}
                </td>
                <td className={`px-4 py-3 text-right font-medium ${hasDue ? "text-warning" : "text-muted"}`}>
                  {hasDue ? `₹${reservation.balanceDue.toLocaleString("en-IN")}` : "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={reservation.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {onEdit && reservation.status === "confirmed" && (
                      <EditIconButton label="Edit booking" title="Edit booking" onClick={() => onEdit(reservation)} />
                    )}
                    {onView && <ViewIconButton label="View booking" title="View booking" onClick={() => onView(reservation)} />}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
