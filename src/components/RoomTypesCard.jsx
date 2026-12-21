import { useState } from "react"
import Card from "./Card"
import { TextInput } from "./FormControls"
import ErrorMessage from "./ErrorMessage"
import EntityListRow from "./EntityListRow"
import DashedAddButton from "./DashedAddButton"
import { useCrudList } from "../lib/useCrudList"
import { useCreateRoomTypeMutation, useDeleteRoomTypeMutation } from "../store/apiSlice"

// Property Settings §6 "Room & room-type management" (PRD.md §4.8,
// SCHEMA.md §7 `room_types`). Each add/delete hits the API immediately —
// unlike Property Info/Tax/Cancellation, room types are their own
// collection, not a field embedded in the Property document.
export default function RoomTypesCard({ propertyId, roomTypes, loading }) {
  const [name, setName] = useState("")
  const [basePrice, setBasePrice] = useState("")
  const [maxOccupancy, setMaxOccupancy] = useState("")
  const [amenities, setAmenities] = useState("")
  const { adding, rowError, deletingId, handleAdd, handleDelete } = useCrudList()
  const [createRoomType] = useCreateRoomTypeMutation()
  const [deleteRoomType] = useDeleteRoomTypeMutation()

  const addRoomType = () =>
    handleAdd(
      () => (!name || name.trim().length < 2 ? "Enter a valid room type name." : null),
      async () => {
        await createRoomType({
          propertyId,
          name: name.trim(),
          basePrice: basePrice === "" ? null : Number(basePrice),
          maxOccupancy: maxOccupancy === "" ? null : Number(maxOccupancy),
          amenities: amenities
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
        }).unwrap()
        setName("")
        setBasePrice("")
        setMaxOccupancy("")
        setAmenities("")
      }
    )

  return (
    <Card title="Room Types">
      <div className="flex flex-col gap-3">
        {loading ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : roomTypes.length === 0 ? (
          <p className="text-sm text-muted">No room types yet — add one below.</p>
        ) : (
          roomTypes.map((roomType) => (
            <EntityListRow
              key={roomType._id}
              title={roomType.name}
              subtitle={`${roomType.basePrice != null ? `₹${roomType.basePrice}` : "No price set"}${
                roomType.maxOccupancy != null ? ` · Up to ${roomType.maxOccupancy} guests` : ""
              }${roomType.amenities?.length ? ` · ${roomType.amenities.join(", ")}` : ""}`}
              deleteLabel="Remove room type"
              deleting={deletingId === roomType._id}
              onDelete={() => handleDelete(roomType._id, () => deleteRoomType(roomType._id).unwrap())}
            />
          ))
        )}

        <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
          <TextInput
            className="sm:col-span-2"
            placeholder="Name (e.g. Deluxe)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextInput type="number" min="0" placeholder="Base price" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} />
          <TextInput
            type="number"
            min="1"
            placeholder="Max occupancy"
            value={maxOccupancy}
            onChange={(e) => setMaxOccupancy(e.target.value)}
          />
          <TextInput
            className="sm:col-span-4"
            placeholder="Amenities (comma separated, e.g. AC, WiFi, TV)"
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
          />
        </div>

        {rowError && <ErrorMessage message={rowError} />}

        <DashedAddButton onClick={addRoomType} loading={adding}>
          + Add Room Type
        </DashedAddButton>
      </div>
    </Card>
  )
}
