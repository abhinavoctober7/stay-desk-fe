// Compact label/value grid for read-only views (View Booking's Dates/Rooms,
// Guests, Payment sections) — tighter than stacking individual <Field>
// blocks (each with its own label-margin + the parent's flex gap), which
// reads as sparse/loose once there's no input box giving each field visual
// weight. Matches the boxed grid BookingDetail already used for Check-in/
// Check-out before those fields had a home inside the embedded view.
export default function InfoGrid({ cols = 4, className = "", children }) {
  const colsClass = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" }[cols] ?? "sm:grid-cols-4"
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-3 rounded-md border border-border bg-nav-surface px-4 py-3 text-sm ${colsClass} ${className}`}>
      {children}
    </div>
  )
}

export function InfoItem({ label, children, full = false }) {
  return (
    <div className={full ? "col-span-2" : ""}>
      <p className="text-xs text-muted">{label}</p>
      <p className="font-medium text-foreground">{children ?? "—"}</p>
    </div>
  )
}
