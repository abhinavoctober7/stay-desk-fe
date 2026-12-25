import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ChevronDownIcon, CheckIcon, CloseIcon } from "./icons"

// Custom dropdown — THEME.md §4 "Custom Dropdown (replaces native <select>)".
// Trigger is an input-styled field; popover is a dark card with the selected
// row highlighted in coral and a checkmark. Closes on outside click or Escape.
// The popover is rendered in a portal to <body>, positioned via `fixed`
// coordinates computed from the trigger's bounding rect — not a plain
// `absolute` child — so it never gets clipped by an ancestor's
// `overflow-y-auto` (e.g. a scrollable Modal body).
// `footer(close)` — optional extra row pinned below the (scrollable) options
// list, e.g. a "+ Add" action — call `close()` from it to dismiss the popover.
// `searchable` — for long option lists (e.g. City/State), shows a type-to-filter
// box pinned above the options instead of making the user scroll to find one.
// `clearable` — shows an "×" to reset back to no selection. Opt-in and off by
// default: plenty of selects (the property switcher, a tax row's type, a
// room's room type) are never meant to go empty.
export default function Dropdown({
  value,
  onChange,
  options,
  placeholder = "Select…",
  placement = "bottom",
  error = false,
  className = "",
  footer,
  searchable = false,
  clearable = false,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [coords, setCoords] = useState(null)
  const rootRef = useRef(null)
  const popoverRef = useRef(null)
  const searchRef = useRef(null)

  const updateCoords = () => {
    if (!rootRef.current) return
    const rect = rootRef.current.getBoundingClientRect()
    // "modal-top" — pin the popover to the top of the enclosing Modal's
    // scrollable body (just below its header/step-indicator) instead of
    // anchoring to the trigger's own position. For a field near the bottom
    // of a tall step (e.g. Create Booking's Source of Booking), opening
    // relative to the trigger still lands mid-screen; this keeps the list
    // somewhere predictable and always fully visible.
    if (placement === "modal-top") {
      const modalBody = rootRef.current.closest("[data-modal-dialog]")?.querySelector("[data-modal-body]")
      if (modalBody) {
        const bodyRect = modalBody.getBoundingClientRect()
        setCoords({ left: rect.left, width: rect.width, top: bodyRect.top + 8 })
        return
      }
    }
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
    if (!open) {
      setQuery("")
    } else if (searchable) {
      searchRef.current?.focus()
    }
  }, [open, searchable])

  const selected = options.find((o) => o.value === value)
  const visibleOptions =
    searchable && query.trim() ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase())) : options

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-md border border-border bg-input-bg px-3.5 text-[15px] font-medium text-input-text outline-none transition-colors hover:border-border-hover focus:border-accent focus:ring-2 focus:ring-accent/30 ${
          error ? "!border-danger focus:!border-danger focus:!ring-danger/30" : ""
        }`}
      >
        <span className={`flex min-w-0 flex-1 items-center gap-2 ${selected ? "" : "text-placeholder font-normal"}`}>
          {selected?.dotColor && <span className={`h-2 w-2 shrink-0 rounded-full ${selected.dotColor}`} />}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {clearable && selected && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear selection"
              onClick={(e) => {
                e.stopPropagation()
                onChange("")
              }}
              className="rounded p-0.5 text-muted transition hover:text-foreground"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDownIcon className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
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
              width: coords.width,
              ...(placement === "modal-top"
                ? { top: coords.top }
                : placement === "top"
                  ? { bottom: window.innerHeight - coords.top + 6 }
                  : { top: coords.bottom + 6 }),
            }}
            className="z-[100] overflow-hidden rounded-md border border-border bg-nav-surface shadow-lg shadow-black/40"
          >
            {searchable && (
              <div className="border-b border-border p-1.5">
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Search…"
                  className="w-full rounded-md border border-border bg-input-bg px-2.5 py-1.5 text-sm text-input-text outline-none placeholder-placeholder focus:border-accent"
                />
              </div>
            )}
            <div className="max-h-60 overflow-y-auto p-1">
              {visibleOptions.length === 0 ? (
                <p className="px-3 py-2 text-sm text-muted">No matches.</p>
              ) : (
                visibleOptions.map((option) => {
                  const isSelected = option.value === value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        onChange(option.value)
                        setOpen(false)
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                        isSelected ? "bg-accent/15 text-foreground" : "text-tertiary hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {option.dotColor && <span className={`h-2 w-2 shrink-0 rounded-full ${option.dotColor}`} />}
                        <span className="truncate">{option.label}</span>
                      </span>
                      {isSelected && <CheckIcon className="h-4 w-4 shrink-0 text-accent" />}
                    </button>
                  )
                })
              )}
            </div>
            {footer && <div className="border-t border-border p-1">{footer(() => setOpen(false))}</div>}
          </div>,
          document.body
        )}
    </div>
  )
}
