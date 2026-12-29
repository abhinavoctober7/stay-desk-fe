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
// every available room is visible at a glance. Rooms that are booked for
// the dates, dirty, occupied, or in maintenance are hidden entirely rather
// than shown-but-disabled — unless already selected (so toggling a pick
// off never disappears out from under you if its status changes after
// selection, e.g. mid-edit). Clicking a tile toggles its selection (a
// genuine multi-select, not one room at a time); the caller keeps one
// entry per selected room for its own nightly rate/pricing.
export default function RoomMultiSelect({ rooms, selectedRoomIds, onToggle }) {
  const visibleRooms = rooms.filter((room) => {
    const bookable = room.housekeepingStatus === "available" && room.availableForDates !== false
    return bookable || selectedRoomIds.includes(room._id)
  })

  return (
    <div className="flex flex-col gap-2.5">
      {visibleRooms.length === 0 ? (
        <p className="px-3 py-4 text-center text-sm text-muted">No rooms available.</p>
      ) : (
        <div className="grid max-h-64 grid-cols-5 gap-1.5 overflow-y-auto rounded-md border border-border p-1.5 sm:grid-cols-7">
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
                className={`relative flex flex-col items-center gap-0.5 rounded-md border p-1.5 text-center transition ${
                  ROOM_CARD_TONES[room.housekeepingStatus] ?? "border-border bg-surface-2"
                } ${isSelected ? "ring-2 ring-accent" : ""} ${
                  clickable ? "cursor-pointer hover:border-accent" : "cursor-not-allowed opacity-40"
                }`}
              >
                {isSelected && (
                  <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-accent text-white">
                    <CheckIcon className="h-2 w-2" />
                  </span>
                )}
                <span className="truncate text-xs font-semibold text-foreground">{room.roomNumber}</span>
                <span className="w-full truncate text-[9px] text-tertiary">{room.roomTypeId?.name ?? "Unknown"}</span>
                {bookedForDates ? (
                  <span className="inline-flex rounded-md bg-danger/15 px-1.5 py-0.5 text-[10px] font-medium text-danger">
                    Booked
                  </span>
                ) : (
                  <StatusBadge status={room.housekeepingStatus} className="!px-1.5 !py-0.5 !text-[10px]" />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
