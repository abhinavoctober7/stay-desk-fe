import { useState } from "react"
import Modal from "./Modal"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import { TextInput } from "./FormControls"
import DigitsInput from "./DigitsInput"
import Dropdown from "./Dropdown"
import { useCreateRoomMutation, useBulkCreateRoomsMutation } from "../store/apiSlice"

const MODES = [
  { value: "single", label: "Single" },
  { value: "range", label: "Range" },
]

// "+ Add Room" as a modal (Property Settings §6) instead of an always-visible
// inline form — same shape as AddRoomTypeModal. No capacity/amenities here —
// those live on the room type (Room Types step), not per-room. "Range" mode
// bulk-creates one room per number in [from, to] via POST /api/rooms/bulk,
// which stops (and surfaces an error) at the first number that already exists.
export default function AddRoomModal({ propertyId, roomTypeOptions, onClose }) {
  const [mode, setMode] = useState("single")
  const [roomNumber, setRoomNumber] = useState("")
  const [rangeFrom, setRangeFrom] = useState("")
  const [rangeTo, setRangeTo] = useState("")
  const [floor, setFloor] = useState("")
  const [roomTypeId, setRoomTypeId] = useState("")
  const [error, setError] = useState("")
  const [createRoom, { isLoading: creatingSingle }] = useCreateRoomMutation()
  const [bulkCreateRooms, { isLoading: creatingRange }] = useBulkCreateRoomsMutation()
  const saving = creatingSingle || creatingRange

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    if (!roomTypeId) {
      setError("Select a room type.")
      return
    }

    if (mode === "single") {
      if (!roomNumber.trim()) {
        setError("Enter a valid room number.")
        return
      }
      try {
        await createRoom({
          propertyId,
          roomTypeId,
          roomNumber: roomNumber.trim(),
          floor: floor.trim() || null,
        }).unwrap()
        onClose()
      } catch (err) {
        setError(err.message)
      }
      return
    }

    const from = Number(rangeFrom)
    const to = Number(rangeTo)
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from) {
      setError("Enter a valid room number range.")
      return
    }
    if (to - from + 1 > 50) {
      setError("Range is too large — add at most 50 rooms at a time.")
      return
    }
    try {
      await bulkCreateRooms({ propertyId, roomTypeId, floor: floor.trim() || null, from, to }).unwrap()
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal
      title="Add Room"
      onClose={onClose}
      maxWidth="max-w-lg"
      footer={
        <div className="flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onClose} disabled={saving} className="!w-auto px-5">
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" form="add-room-form" loading={saving} className="!w-auto px-5">
            {mode === "single" ? "Add Room" : "Add Rooms"}
          </PrimaryButton>
        </div>
      }
    >
      <form id="add-room-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex gap-1.5 rounded-md border border-border bg-surface-2 p-1">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMode(m.value)}
              className={`flex-1 rounded px-3 py-1.5 text-sm font-medium transition ${
                mode === m.value ? "bg-accent text-white" : "text-tertiary hover:text-foreground"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === "single" ? (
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
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-label">From</label>
              <TextInput type="number" min="1" value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value)} placeholder="10" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-label">To</label>
              <TextInput type="number" min="1" value={rangeTo} onChange={(e) => setRangeTo(e.target.value)} placeholder="100" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-label">Room Type</label>
              <Dropdown value={roomTypeId} onChange={setRoomTypeId} options={roomTypeOptions} placeholder="Room type" />
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-label">Floor</label>
          <DigitsInput value={floor} onChange={setFloor} maxLength={3} placeholder="Floor (optional)" />
        </div>

        <ErrorMessage message={error} />
      </form>
    </Modal>
  )
}
