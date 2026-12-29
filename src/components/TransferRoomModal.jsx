import { useState } from "react"
import Modal from "./Modal"
import Dropdown from "./Dropdown"
import ErrorMessage from "./ErrorMessage"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import { useListRoomsForDatesQuery, useTransferRoomMutation } from "../store/apiSlice"
import { toISODate } from "../lib/date"

// Room shift — no room-type restriction, any other active room of this
// property is a valid target. `useListRoomsForDatesQuery` (already built
// for Create Booking's room picker) marks each one `availableForDates` for
// free — reused here rather than re-deriving availability client-side.
// Queried from today onward (not the booking's original check-in date,
// which is already in the past for a checked-in guest) since only
// remaining nights can actually move. The agreed nightlyRate carries over
// unchanged even across a room-type change — this is a reassignment, not a
// re-price. Triggered per-room from BookingDetail's Room Status card, so
// `room` is already known going in — no "from room" picker needed here.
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

  const candidates = (data?.rooms ?? []).filter((r) => r._id !== room.roomId?._id)
  const options = candidates.map((r) => {
    const typeName = r.roomTypeId?.name
    const label = typeName ? `Room ${r.roomNumber} — ${typeName}` : `Room ${r.roomNumber}`
    return { value: r._id, label: r.availableForDates === false ? `${label} (unavailable)` : label }
  })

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
          Move this guest to a different room. Only the remaining nights move — nights already stayed keep their history
          against Room {room.roomId?.roomNumber}. The agreed rate carries over as-is.
        </p>
        {isLoading ? (
          <p className="text-sm text-muted">Loading available rooms…</p>
        ) : options.length === 0 ? (
          <p className="text-sm text-muted">No other room exists for this property.</p>
        ) : (
          <Dropdown value={toRoomId} onChange={setToRoomId} options={options} placeholder="Select a room" />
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
