import { useState } from "react"
import Modal from "./Modal"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import { TextInput } from "./FormControls"
import AmenitiesInput from "./AmenitiesInput"
import { useUpdateRoomTypeMutation } from "../store/apiSlice"

// Opened via the eye icon on a Room Types grid row — same fields as
// AddRoomTypeModal, pre-filled from the existing `roomType` and saved with
// updateRoomType instead of createRoomType.
export default function EditRoomTypeModal({ roomType, onClose }) {
  const [name, setName] = useState(roomType.name ?? "")
  const [basePrice, setBasePrice] = useState(roomType.basePrice != null ? String(roomType.basePrice) : "")
  const [maxOccupancy, setMaxOccupancy] = useState(roomType.maxOccupancy != null ? String(roomType.maxOccupancy) : "")
  const [maxChildOccupancy, setMaxChildOccupancy] = useState(
    roomType.maxChildOccupancy != null ? String(roomType.maxChildOccupancy) : ""
  )
  const [amenities, setAmenities] = useState(roomType.amenities ?? [])
  const [error, setError] = useState("")
  const [updateRoomType, { isLoading: saving }] = useUpdateRoomTypeMutation()

  const handleSave = async (e) => {
    e.preventDefault()
    setError("")
    if (!name || name.trim().length < 2) {
      setError("Enter a valid room type name.")
      return
    }
    try {
      await updateRoomType({
        id: roomType._id,
        name: name.trim(),
        basePrice: basePrice === "" ? null : Number(basePrice),
        maxOccupancy: maxOccupancy === "" ? null : Number(maxOccupancy),
        maxChildOccupancy: maxChildOccupancy === "" ? null : Number(maxChildOccupancy),
        amenities,
      }).unwrap()
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal
      title="Edit Room Type"
      onClose={onClose}
      maxWidth="max-w-lg"
      footer={
        <div className="flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onClose} disabled={saving} className="!w-auto px-5">
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" form="edit-room-type-form" loading={saving} className="!w-auto px-5">
            Save Changes
          </PrimaryButton>
        </div>
      }
    >
      <form id="edit-room-type-form" onSubmit={handleSave} className="flex flex-col gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-label">Name</label>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (e.g. Deluxe)" autoFocus />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-label">Base Price</label>
            <TextInput type="number" min="0" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} placeholder="Base price" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-label">Max Occupancy</label>
            <TextInput
              type="number"
              min="1"
              value={maxOccupancy}
              onChange={(e) => setMaxOccupancy(e.target.value)}
              placeholder="Max occupancy"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-label">Max Occupancy (Children)</label>
            <TextInput
              type="number"
              min="0"
              value={maxChildOccupancy}
              onChange={(e) => setMaxChildOccupancy(e.target.value)}
              placeholder="Max child occupancy"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-label">Amenities</label>
          <AmenitiesInput value={amenities} onChange={setAmenities} />
        </div>

        <ErrorMessage message={error} />
      </form>
    </Modal>
  )
}
