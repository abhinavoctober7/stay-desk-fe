import { useState } from "react"
import Card from "./Card"
import Dropdown from "./Dropdown"
import { TextInput } from "./FormControls"
import ErrorMessage from "./ErrorMessage"
import EntityListRow from "./EntityListRow"
import DashedAddButton from "./DashedAddButton"
import { useCrudList } from "../lib/useCrudList"
import { useCreateRoomMutation, useDeleteRoomMutation } from "../store/apiSlice"

// Property Settings §6 "Room & room-type management" (PRD.md §4.8,
// SCHEMA.md §8 `rooms`). Requires at least one room type to exist first
// (rooms reference a room type). Housekeeping status isn't editable here —
// that's the Room Status module (PRD.md §4.2), not Property Settings.
export default function RoomsCard({ propertyId, rooms, roomTypes, loading }) {
  const [roomNumber, setRoomNumber] = useState("")
  const [floor, setFloor] = useState("")
  const [capacity, setCapacity] = useState("")
  const [roomTypeId, setRoomTypeId] = useState("")
  const [amenities, setAmenities] = useState("")
  const { adding, rowError, deletingId, handleAdd, handleDelete } = useCrudList()
  const [createRoom] = useCreateRoomMutation()
  const [deleteRoom] = useDeleteRoomMutation()

  const roomTypeOptions = roomTypes.map((roomType) => ({ value: roomType._id, label: roomType.name }))

  const addRoom = () =>
    handleAdd(
      () => {
        if (!roomNumber.trim()) return "Enter a valid room number."
        if (!roomTypeId) return "Select a room type."
        return null
      },
      async () => {
        await createRoom({
          propertyId,
          roomTypeId,
          roomNumber: roomNumber.trim(),
          floor: floor.trim() || null,
          capacity: capacity === "" ? null : Number(capacity),
          amenities: amenities
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
        }).unwrap()
        setRoomNumber("")
        setFloor("")
        setCapacity("")
        setRoomTypeId("")
        setAmenities("")
      }
    )

  if (roomTypes.length === 0) {
    return (
      <Card title="Rooms">
        <p className="text-sm text-muted">Add a room type above before adding rooms.</p>
      </Card>
    )
  }

  return (
    <Card title="Rooms">
      <div className="flex flex-col gap-3">
        {loading ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : rooms.length === 0 ? (
          <p className="text-sm text-muted">No rooms yet — add one below.</p>
        ) : (
          rooms.map((room) => (
            <EntityListRow
              key={room._id}
              title={`Room ${room.roomNumber}`}
              subtitle={`${room.roomTypeId?.name ?? "Unknown type"}${room.floor ? ` · Floor ${room.floor}` : ""}${
                room.capacity != null ? ` · ${room.capacity} guests` : ""
              }${room.amenities?.length ? ` · ${room.amenities.join(", ")}` : ""}`}
              deleteLabel="Remove room"
              deleting={deletingId === room._id}
              onDelete={() => handleDelete(room._id, () => deleteRoom(room._id).unwrap())}
            />
          ))
        )}

        <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
          <TextInput placeholder="Room number" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
          <TextInput placeholder="Floor (optional)" value={floor} onChange={(e) => setFloor(e.target.value)} />
          <TextInput type="number" min="1" placeholder="Capacity" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          <Dropdown
            value={roomTypeId}
            onChange={setRoomTypeId}
            options={roomTypeOptions}
            placeholder="Room type"
            placement="top"
          />
          <TextInput
            className="sm:col-span-4"
            placeholder="Amenities (comma separated, e.g. Sea View, Balcony)"
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
          />
        </div>

        {rowError && <ErrorMessage message={rowError} />}

        <DashedAddButton onClick={addRoom} loading={adding}>
          + Add Room
        </DashedAddButton>
      </div>
    </Card>
  )
}
