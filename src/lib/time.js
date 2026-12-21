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
