// "HH:MM" (24-hour, as stored — SCHEMA.md §4 `check_in_time`/`check_out_time`)
// <-> 12-hour display label helpers, for time-of-day Dropdown options.

function formatLabel(hour24, minute) {
  const period = hour24 < 12 ? "AM" : "PM"
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12
  return `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`
}

export function timeOptions(stepMinutes = 30) {
  const options = []
  for (let totalMinutes = 0; totalMinutes < 24 * 60; totalMinutes += stepMinutes) {
    const hour = Math.floor(totalMinutes / 60)
    const minute = totalMinutes % 60
    const value = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
    options.push({ value, label: formatLabel(hour, minute) })
  }
  return options
}

// "14:00" -> "02:00 PM" — for displaying a single stored HH:MM value (e.g.
// a property's configured check-in time) rather than a Dropdown's options.
export function formatTime12h(hhmm) {
  if (!hhmm) return null
  const [hour, minute] = hhmm.split(":").map(Number)
  return formatLabel(hour, minute)
}

// "HH:MM" for right now, in the same zero-padded 24-hour shape stored
// values use — lets a time-of-day gate (e.g. "has check-in time passed
// today?") compare two HH:MM strings lexically instead of juggling Date
// objects across a day boundary.
export function currentTimeHHMM() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
}
