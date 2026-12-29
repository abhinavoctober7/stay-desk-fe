import { useState } from "react"
import Modal from "./Modal"
import RoomMultiSelect from "./RoomMultiSelect"
import ErrorMessage from "./ErrorMessage"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import { useListRoomsForDatesQuery, useTransferRoomMutation } from "../store/apiSlice"
import { toISODate } from "../lib/date"

// Room shift — same room type only (no price change), any OTHER active
// room of that type that's actually free for the remaining stay.
// `useListRoomsForDatesQuery` (already built for Create Booking's room
// picker) marks each one `availableForDates` — reused here to pre-filter
// the candidate list down to genuinely available rooms, same as New
// Booking's room step. Reuses `RoomMultiSelect`'s tile grid for a familiar
// picker, driven as a single-select (selecting a new tile just replaces
// the one selection rather than toggling multiple on). Queried from today
// onward (not the booking's original check-in date, which is already in
// the past for a checked-in guest) since only remaining nights can
// actually move. The agreed nightlyRate carries over as-is.
export default function TransferRoomModal({ reservation, room, onClose }) {
  const [toRoomId, setToRoomId] = useState("")
  const [error, setError] = useState("")
  const { data, isLoading } = useListRoomsForDatesQuery({
    propertyId: reservation.propertyId,
    checkInDate: toISODate(new Date()),
    checkOutDate: reservation.checkOutDate,
    excludeReservationId: reservation._id,
  })
  const [transferRoom, { isLoading: transferring }] = useTransferRoomMutation()

  const roomTypeId = room.roomTypeId?._id ?? room.roomTypeId
  const candidates = (data?.rooms ?? []).filter(
    (r) =>
      r._id !== room.roomId?._id &&
      r.availableForDates !== false &&
      String(r.roomTypeId?._id ?? r.roomTypeId) === String(roomTypeId)
  )

  const handleConfirm = async () => {
    setError("")
    if (!toRoomId) return setError("Select a room to transfer to.")
    try {
      await transferRoom({ id: reservation._id, fromRoomId: room.roomId?._id, toRoomId }).unwrap()
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title={`Transfer Room ${room.roomId?.roomNumber}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">
          Move this guest to a different {room.roomTypeId?.name ?? ""} room. Only the remaining nights move — nights
          already stayed keep their history against Room {room.roomId?.roomNumber}. The agreed rate carries over as-is.
        </p>
        {isLoading ? (
          <p className="text-sm text-muted">Loading available rooms…</p>
        ) : candidates.length === 0 ? (
          <p className="text-sm text-muted">No other room of this type is available for these dates.</p>
        ) : (
          <RoomMultiSelect
            rooms={candidates}
            selectedRoomIds={toRoomId ? [toRoomId] : []}
            onToggle={(id) => setToRoomId(id)}
          />
        )}
        {error && <ErrorMessage message={error} />}
        <div className="flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onClose} className="!w-auto px-4">
            Cancel
          </SecondaryButton>
          <PrimaryButton type="button" onClick={handleConfirm} loading={transferring} disabled={!toRoomId} className="!w-auto px-4">
            Transfer
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  )
}
