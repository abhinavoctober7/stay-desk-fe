import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ChevronLeftIcon, ChevronRightIcon, CalendarIcon } from "./icons"
import { toISODate, parseISODate, formatDisplayDate, MONTH_LABELS, WEEKDAY_LABELS } from "../lib/date"

// Custom date picker — THEME.md's "never native browser chrome" rule applies
// to `<input type="date">` just like it does to `<select>`. Trigger matches
// Dropdown's input-styled button; popover is a month grid in the same dark
// card style. `minDateIso`/`maxDateIso` (inclusive) disable out-of-range days.
// Popover renders in a portal to <body> with `fixed` coordinates computed
// from the trigger's bounding rect — same reasoning as Dropdown.jsx: a plain
// `absolute` child can get clipped by an ancestor's `overflow-y-auto` (e.g. a
// scrollable Modal body), which made the calendar render underneath content
// further down the form (like Create Booking's Rooms grid) instead of over it.
export default function DatePicker({ value, onChange, placeholder = "Select date", minDateIso, maxDateIso, placement = "bottom", error = false, className = "" }) {
  const [open, setOpen] = useState(false)
  const [viewDate, setViewDate] = useState(() => parseISODate(value) || parseISODate(minDateIso) || new Date())
  const [coords, setCoords] = useState(null)
  const rootRef = useRef(null)
  const popoverRef = useRef(null)

  const updateCoords = () => {
    if (!rootRef.current) return
    const rect = rootRef.current.getBoundingClientRect()
    setCoords({ left: rect.left, width: rect.width, top: rect.top, bottom: rect.bottom })
  }

  useLayoutEffect(() => {
    if (!open) return
    updateCoords()
  }, [open])

  useEffect(() => {
    if (!open) return
    function handlePointerDown(e) {
      if (rootRef.current?.contains(e.target)) return
      if (popoverRef.current?.contains(e.target)) return
      setOpen(false)
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setOpen(false)
    }
    function handleReposition() {
      updateCoords()
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    window.addEventListener("resize", handleReposition)
    window.addEventListener("scroll", handleReposition, true)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("resize", handleReposition)
      window.removeEventListener("scroll", handleReposition, true)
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

      {open &&
        coords &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              left: coords.left,
              width: 288,
              ...(placement === "top" ? { bottom: window.innerHeight - coords.top + 6 } : { top: coords.bottom + 6 }),
            }}
            className="z-[100] rounded-md border border-border bg-nav-surface p-3 shadow-lg shadow-black/40"
          >
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewDate(new Date(year, month - 1, 1))}
                className="rounded-md p-1 text-muted transition hover:bg-foreground/5 hover:text-foreground"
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
                className="rounded-md p-1 text-muted transition hover:bg-foreground/5 hover:text-foreground"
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
                      selected ? "bg-accent text-white" : "text-tertiary hover:bg-foreground/5 hover:text-foreground"
                    }`}
                  >
                    {day}
                  </button>
                )
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
