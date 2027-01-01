// Balance-due table cell — amber amount when something's owed, muted em-dash
// otherwise. Shared by every dense booking list (Bookings, Check-In/
// Check-Out) so the "owes money" treatment can't drift between them.
// `suppressed` hides a nonzero balance as "—" for rows where it isn't
// meaningful (e.g. a cancelled booking — BookingsTable's prior behavior).
export default function DueAmount({ amount, suppressed = false }) {
  const hasDue = amount > 0 && !suppressed
  return (
    <span className={`font-medium ${hasDue ? "text-warning" : "text-muted"}`}>
      {hasDue ? `₹${amount.toLocaleString("en-IN")}` : "—"}
    </span>
  )
}
