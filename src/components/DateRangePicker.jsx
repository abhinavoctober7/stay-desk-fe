import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ChevronLeftIcon, ChevronRightIcon, CalendarIcon, CloseIcon } from "./icons"
import { toISODate, parseISODate, formatDisplayDate, MONTH_LABELS, WEEKDAY_LABELS } from "../lib/date"

// Single-box date filter — same trigger/popover chrome as DatePicker, but
// one input rather than a separate From/To pair (which ate too much of the
// Bookings header row). Two modes, toggled inside the popover: "Date
// Range" (first click sets the start, next click sets the end — clicking
// before an already-complete range starts a fresh one instead of extending
// it) and "Single Date" (one click picks that exact day, from and to both
// set to it, popover closes immediately).
export default function DateRangePicker({ from, to, onChange, placeholder = "Date Select", placement = "bottom", className = "" }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState("range")
  const [viewDate, setViewDate] = useState(() => parseISODate(from) || new Date())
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
    if (open) setViewDate(parseISODate(from) || new Date())
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells = []
  for (let i = 0; i < firstWeekday; i++) cells.push(null)
  for (let day = 1; day <= daysInMonth; day++) cells.push(day)

  const handlePick = (iso) => {
    if (mode === "single") {
      onChange({ from: iso, to: iso })
      setOpen(false)
      return
    }
    if (!from || (from && to)) {
      onChange({ from: iso, to: "" })
      return
    }
    if (iso < from) {
      onChange({ from: iso, to: from })
    } else {
      onChange({ from, to: iso })
    }
    setOpen(false)
  }

  const label =
    from && to && from === to
      ? formatDisplayDate(from)
      : from && to
        ? `${formatDisplayDate(from)} – ${formatDisplayDate(to)}`
        : from
          ? `${formatDisplayDate(from)} – …`
          : ""

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center gap-2 rounded-md border border-border bg-input-bg px-3.5 text-[15px] font-medium text-input-text outline-none transition-colors hover:border-border-hover focus:border-accent focus:ring-2 focus:ring-accent/30"
      >
        <CalendarIcon className="h-4 w-4 shrink-0 text-muted" />
        <span className={`flex-1 truncate text-left ${label ? "" : "text-placeholder font-normal"}`}>{label || placeholder}</span>
        {label && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Clear date range"
            onClick={(e) => {
              e.stopPropagation()
              onChange({ from: "", to: "" })
            }}
            className="rounded p-0.5 text-muted transition hover:text-foreground"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </span>
        )}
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
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-md bg-surface-2 p-1 text-xs font-medium">
              {[
                { key: "range", label: "Date Range" },
                { key: "single", label: "Single Date" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    // A selection made in one mode isn't meaningful in the
                    // other (a multi-day range has no single "the" date; a
                    // lone day isn't a real range endpoint) — switching
                    // modes clears whatever was picked so the calendar opens
                    // on a clean slate instead of carrying over a selection
                    // that would render confusingly (e.g. Single Date still
                    // showing an old range highlighted end-to-end).
                    if (opt.key !== mode) onChange({ from: "", to: "" })
                    setMode(opt.key)
                  }}
                  className={`rounded-md py-1.5 transition-colors ${mode === opt.key ? "bg-accent text-white" : "text-tertiary hover:text-foreground"
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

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
                const isEndpoint = iso === from || iso === to
                const inRange = from && to && iso > from && iso < to
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => handlePick(iso)}
                    className={`rounded-md py-1.5 text-sm transition-colors ${isEndpoint
                      ? "bg-accent text-white"
                      : inRange
                        ? "bg-accent/15 text-foreground"
                        : "text-tertiary hover:bg-foreground/5 hover:text-foreground"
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
