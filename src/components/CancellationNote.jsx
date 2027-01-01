// "Cancelled: <reason> — Advance refunded/not refunded" — shared by Booking
// Detail and the Check-In/Check-Out detail view so the two can't drift on
// how a cancelled booking's reason/refund decision is shown. Renders
// nothing for a non-cancelled booking, or a cancelled one with neither a
// reason nor a recorded refund decision.
export default function CancellationNote({ booking }) {
  if (booking.status !== "cancelled") return null
  if (!booking.cancellationReason && booking.advanceRefunded == null) return null

  return (
    <p className="text-sm text-danger">
      Cancelled
      {booking.cancellationReason ? `: ${booking.cancellationReason}` : ""}
      {booking.advanceRefunded != null && ` — Advance ${booking.advanceRefunded ? "refunded" : "not refunded"}`}
    </p>
  )
}
