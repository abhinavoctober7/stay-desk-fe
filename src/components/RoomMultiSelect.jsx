import { useState } from "react"
import StatusBadge from "./StatusBadge"
import { CheckIcon } from "./icons"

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

// Create Booking's room picker, shown inline rather than behind a dropdown —
// every bookable room is visible at a glance. Clicking a tile toggles its
// selection (a genuine multi-select, not one room at a time); the caller
// keeps one entry per selected room for its own nightly rate/pricing.
export default function RoomMultiSelect({ rooms, selectedRoomIds, onToggle }) {
  const [query, setQuery] = useState("")
  const visibleRooms = query.trim()
    ? rooms.filter((r) => `${r.roomNumber} ${r.roomTypeId?.name ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()))
    : rooms

  return (
    <div className="flex flex-col gap-2.5">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search room number or type…"
        className="w-full rounded-md border border-border bg-input-bg px-3.5 py-2 text-sm text-input-text outline-none placeholder-placeholder focus:border-accent"
      />
      {visibleRooms.length === 0 ? (
        <p className="px-3 py-4 text-center text-sm text-muted">No matches.</p>
      ) : (
        <div className="grid max-h-80 grid-cols-4 gap-2 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-5">
          {visibleRooms.map((room) => {
            const isSelected = selectedRoomIds.includes(room._id)
            const bookedForDates = room.availableForDates === false
            const bookable = room.housekeepingStatus === "available" && !bookedForDates
            // Always clickable if already selected, so toggling off never
            // gets blocked by a status change that happened after selection.
            const clickable = bookable || isSelected
            return (
              <button
                key={room._id}
                type="button"
                disabled={!clickable}
                onClick={() => onToggle(room._id)}
                title={bookedForDates && !isSelected ? "Already booked for the selected dates" : undefined}
                className={`relative flex flex-col items-center gap-1 rounded-md border p-2 text-center transition ${
                  ROOM_CARD_TONES[room.housekeepingStatus] ?? "border-border bg-surface-2"
                } ${isSelected ? "ring-2 ring-accent" : ""} ${
                  clickable ? "cursor-pointer hover:border-accent" : "cursor-not-allowed opacity-40"
                }`}
              >
                {isSelected && (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-white">
                    <CheckIcon className="h-2.5 w-2.5" />
                  </span>
                )}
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
    </div>
  )
}
