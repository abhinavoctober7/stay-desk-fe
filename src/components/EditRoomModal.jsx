import { useState } from "react"
import Modal from "./Modal"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import { TextInput } from "./FormControls"
import DigitsInput from "./DigitsInput"
import Dropdown from "./Dropdown"
import { useUpdateRoomMutation } from "../store/apiSlice"

// Opened via the eye icon on a Rooms row — same fields as AddRoomModal,
// pre-filled from the existing `room` and saved with updateRoom instead of
// createRoom. No capacity/amenities here — those live on the room type
// (Room Types step), not per-room.
export default function EditRoomModal({ room, roomTypeOptions, onClose }) {
  const [roomNumber, setRoomNumber] = useState(room.roomNumber ?? "")
  const [floor, setFloor] = useState(room.floor ?? "")
  const [roomTypeId, setRoomTypeId] = useState(room.roomTypeId?._id ?? "")
  const [error, setError] = useState("")
  const [updateRoom, { isLoading: saving }] = useUpdateRoomMutation()

  const handleSave = async (e) => {
    e.preventDefault()
    setError("")
    if (!roomNumber.trim()) {
      setError("Enter a valid room number.")
      return
    }
    if (!roomTypeId) {
      setError("Select a room type.")
      return
    }
    try {
      await updateRoom({
        id: room._id,
        roomTypeId,
        roomNumber: roomNumber.trim(),
        floor: floor.trim() || null,
      }).unwrap()
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal
      title="Edit Room"
      onClose={onClose}
      maxWidth="max-w-lg"
      footer={
        <div className="flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onClose} disabled={saving} className="!w-auto px-5">
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" form="edit-room-form" loading={saving} className="!w-auto px-5">
            Save Changes
          </PrimaryButton>
        </div>
      }
    >
      <form id="edit-room-form" onSubmit={handleSave} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-label">Room Number</label>
            <TextInput value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} placeholder="Room number" autoFocus />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-label">Room Type</label>
            <Dropdown value={roomTypeId} onChange={setRoomTypeId} options={roomTypeOptions} placeholder="Room type" />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-label">Floor</label>
          <DigitsInput value={floor} onChange={setFloor} maxLength={3} placeholder="Floor (optional)" />
        </div>

        <ErrorMessage message={error} />
      </form>
    </Modal>
  )
}
