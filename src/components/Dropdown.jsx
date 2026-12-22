import { useEffect, useRef, useState } from "react"
import { ChevronDownIcon, CheckIcon } from "./icons"

// Custom dropdown — THEME.md §4 "Custom Dropdown (replaces native <select>)".
// Trigger is an input-styled field; popover is a dark card with the selected
// row highlighted in coral and a checkmark. Closes on outside click or Escape.
// `footer(close)` — optional extra row pinned below the (scrollable) options
// list, e.g. a "+ Add" action — call `close()` from it to dismiss the popover.
export default function Dropdown({
  value,
  onChange,
  options,
  placeholder = "Select…",
  placement = "bottom",
  error = false,
  className = "",
  footer,
}) {
  const [open, setOpen] = useState(false)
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

  const selected = options.find((o) => o.value === value)

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-md border border-border bg-input-bg px-3.5 text-[15px] font-medium text-input-text outline-none transition-colors hover:border-border-hover focus:border-accent focus:ring-2 focus:ring-accent/30 ${
          error ? "!border-danger focus:!border-danger focus:!ring-danger/30" : ""
        }`}
      >
        <span className={`flex min-w-0 items-center gap-2 ${selected ? "" : "text-placeholder font-normal"}`}>
          {selected?.dotColor && <span className={`h-2 w-2 shrink-0 rounded-full ${selected.dotColor}`} />}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDownIcon className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 z-10 overflow-hidden rounded-md border border-border bg-nav-surface shadow-lg shadow-black/40 ${
            placement === "top" ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
          }`}
        >
          <div className="max-h-60 overflow-y-auto p-1">
            {options.map((option) => {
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
            })}
          </div>
          {footer && <div className="border-t border-border p-1">{footer(() => setOpen(false))}</div>}
        </div>
      )}
    </div>
  )
}
