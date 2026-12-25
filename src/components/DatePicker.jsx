import { useEffect, useRef, useState } from "react"
import { ChevronLeftIcon, ChevronRightIcon, CalendarIcon } from "./icons"
import { toISODate, parseISODate, formatDisplayDate, MONTH_LABELS, WEEKDAY_LABELS } from "../lib/date"

// Custom date picker — THEME.md's "never native browser chrome" rule applies
// to `<input type="date">` just like it does to `<select>`. Trigger matches
// Dropdown's input-styled button; popover is a month grid in the same dark
// card style. `minDateIso`/`maxDateIso` (inclusive) disable out-of-range days.
export default function DatePicker({ value, onChange, placeholder = "Select date", minDateIso, maxDateIso, placement = "bottom", error = false, className = "" }) {
  const [open, setOpen] = useState(false)
  const [viewDate, setViewDate] = useState(() => parseISODate(value) || parseISODate(minDateIso) || new Date())
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function handlePointerDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (open) setViewDate(parseISODate(value) || parseISODate(minDateIso) || new Date())
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells = []
  for (let i = 0; i < firstWeekday; i++) cells.push(null)
  for (let day = 1; day <= daysInMonth; day++) cells.push(day)

  const isDisabled = (iso) => (minDateIso && iso < minDateIso) || (maxDateIso && iso > maxDateIso)

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-full items-center gap-2 rounded-md border border-border bg-input-bg px-3.5 text-[15px] font-medium text-input-text outline-none transition-colors hover:border-border-hover focus:border-accent focus:ring-2 focus:ring-accent/30 ${
          error ? "!border-danger focus:!border-danger focus:!ring-danger/30" : ""
        }`}
      >
        <CalendarIcon className="h-4 w-4 shrink-0 text-muted" />
        <span className={`truncate ${value ? "" : "text-placeholder font-normal"}`}>
          {value ? formatDisplayDate(value) : placeholder}
        </span>
      </button>

      {open && (
        <div
          className={`absolute left-0 z-10 w-72 rounded-md border border-border bg-nav-surface p-3 shadow-lg shadow-black/40 ${
            placement === "top" ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
          }`}
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="rounded-md p-1 text-muted transition hover:bg-white/5 hover:text-foreground"
              aria-label="Previous month"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-foreground">
              {MONTH_LABELS[month]} {year}
            </span>
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="rounded-md p-1 text-muted transition hover:bg-white/5 hover:text-foreground"
              aria-label="Next month"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
            {WEEKDAY_LABELS.map((w) => (
              <span key={w} className="py-1">{w}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (day == null) return <span key={`blank-${i}`} />
              const iso = toISODate(new Date(year, month, day))
              const selected = iso === value
              const disabled = isDisabled(iso)
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(iso)
                    setOpen(false)
                  }}
                  className={`rounded-md py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:text-placeholder/50 ${
                    selected ? "bg-accent text-white" : "text-tertiary hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
