// Date helpers shared by DatePicker and anything date-range-based
// (Reservations, and eventually Stay Calendar — PRD.md §4.3).

const MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]
const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
const WEEKDAY_SHORT_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export function toISODate(date) {
  if (!date) return ""
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function parseISODate(iso) {
  if (!iso) return null
  const [y, m, d] = iso.split("-").map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

export function formatDisplayDate(iso) {
  const date = parseISODate(iso)
  if (!date) return ""
  return `${date.getDate()} ${MONTH_LABELS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`
}

// "Fri, 12 Feb 2027" — date-group section headings (Reservations list).
export function formatGroupHeading(iso) {
  const date = parseISODate(iso)
  if (!date) return ""
  return `${WEEKDAY_SHORT_LABELS[date.getDay()]}, ${formatDisplayDate(iso)}`
}

export function addDays(iso, days) {
  const date = parseISODate(iso)
  if (!date) return ""
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

export function nightsBetween(checkInIso, checkOutIso) {
  const checkIn = parseISODate(checkInIso)
  const checkOut = parseISODate(checkOutIso)
  if (!checkIn || !checkOut) return 0
  return Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24))
}

export { MONTH_LABELS, WEEKDAY_LABELS }
