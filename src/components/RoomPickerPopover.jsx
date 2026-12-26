import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ChevronDownIcon } from "./icons"
import StatusBadge from "./StatusBadge"

// Same low-opacity tint per housekeeping status as the Room Status board
// (RoomStatus.jsx's ROOM_CARD_TONES) — a room's tile should look familiar
// to anyone who's used that board already.
const ROOM_CARD_TONES = {
  available: "border-success/30 bg-success/10",
  occupied: "border-info/30 bg-info/10",
  dirty: "border-danger/30 bg-danger/10",
  clean: "border-warning/30 bg-warning/10",
  maintenance: "border-muted/30 bg-muted/10",
}

// Create Booking's room picker — a grid of small square room tiles (number,
// room type, housekeeping status) instead of a plain text dropdown, so
// staff can see at a glance which rooms are actually bookable. A room needs
// housekeepingStatus "available" AND (when the caller passed date-aware
// rooms, i.e. `availableForDates` is present) no conflicting reservation
// for the selected dates. The server still re-checks the date conflict
// authoritatively at submit time regardless.
export default function RoomPickerPopover({
  value,
  onChange,
  rooms,
  excludeRoomIds = [],
  placeholder = "Select room",
  error = false,
  className = "",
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
    setCoords({ left: rect.left, width: Math.max(rect.width, 360), top: rect.top, bottom: rect.bottom })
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
    if (!open) setQuery("")
    else searchRef.current?.focus()
  }, [open])

  const selected = rooms.find((r) => r._id === value)
  const visibleRooms = query.trim()
    ? rooms.filter((r) => `${r.roomNumber} ${r.roomTypeId?.name ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()))
    : rooms

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-md border border-border bg-input-bg px-3.5 text-[15px] font-medium text-input-text outline-none transition-colors hover:border-border-hover focus:border-accent focus:ring-2 focus:ring-accent/30 ${
          error ? "!border-danger focus:!border-danger focus:!ring-danger/30" : ""
        }`}
      >
        <span className={`truncate ${selected ? "" : "font-normal text-placeholder"}`}>
          {selected ? `${selected.roomNumber} · ${selected.roomTypeId?.name ?? "Unknown type"}` : placeholder}
        </span>
        <ChevronDownIcon className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ position: "fixed", left: coords.left, width: coords.width, top: coords.bottom + 6 }}
            className="z-[100] overflow-hidden rounded-md border border-border bg-nav-surface shadow-lg shadow-black/40"
          >
            <div className="border-b border-border p-1.5">
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Search room number or type…"
                className="w-full rounded-md border border-border bg-input-bg px-2.5 py-1.5 text-sm text-input-text outline-none placeholder-placeholder focus:border-accent"
              />
            </div>
            {visibleRooms.length === 0 ? (
              <p className="px-3 py-4 text-center text-sm text-muted">No matches.</p>
            ) : (
              <div className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto p-2">
                {visibleRooms.map((room) => {
                  const isSelected = room._id === value
                  const takenElsewhere = excludeRoomIds.includes(room._id) && !isSelected
                  const bookedForDates = room.availableForDates === false
                  const bookable = room.housekeepingStatus === "available" && !takenElsewhere && !bookedForDates
                  const title = takenElsewhere
                    ? "Already used by another room in this booking"
                    : bookedForDates
                      ? "Already booked for the selected dates"
                      : undefined
                  return (
                    <button
                      key={room._id}
                      type="button"
                      disabled={!bookable}
                      onClick={() => {
                        onChange(room._id)
                        setOpen(false)
                      }}
                      title={title}
                      className={`flex flex-col items-center gap-1 rounded-md border p-2 text-center transition ${
                        ROOM_CARD_TONES[room.housekeepingStatus] ?? "border-border bg-surface-2"
                      } ${isSelected ? "ring-2 ring-accent" : ""} ${
                        bookable ? "cursor-pointer hover:border-accent" : "cursor-not-allowed opacity-40"
                      }`}
                    >
                      <span className="truncate text-sm font-semibold text-foreground">{room.roomNumber}</span>
                      <span className="w-full truncate text-[10px] text-tertiary">{room.roomTypeId?.name ?? "Unknown"}</span>
                      {bookedForDates ? (
                        <span className="inline-flex rounded-md bg-danger/15 px-2 py-0.5 text-[11px] font-medium text-danger">
                          Booked
                        </span>
                      ) : (
                        <StatusBadge status={room.housekeepingStatus} />
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  )
}
