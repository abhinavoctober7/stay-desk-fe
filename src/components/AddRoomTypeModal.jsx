import { useState } from "react"
import Modal from "./Modal"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import { TextInput } from "./FormControls"
import AmenitiesInput from "./AmenitiesInput"
import { useCreateRoomTypeMutation } from "../store/apiSlice"

// "+ Add Room Type" as a modal (Property Settings §6) instead of an always-
// visible inline form — same shape as CreatePropertyModal.
export default function AddRoomTypeModal({ propertyId, onClose }) {
  const [name, setName] = useState("")
  const [basePrice, setBasePrice] = useState("")
  const [maxOccupancy, setMaxOccupancy] = useState("")
  const [maxChildOccupancy, setMaxChildOccupancy] = useState("")
  const [amenities, setAmenities] = useState([])
  const [error, setError] = useState("")
  const [createRoomType, { isLoading: creating }] = useCreateRoomTypeMutation()

  const handleCreate = async (e) => {
    e.preventDefault()
    setError("")
    if (!name || name.trim().length < 2) {
      setError("Enter a valid room type name.")
      return
    }
    try {
      await createRoomType({
        propertyId,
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
      title="Add Room Type"
      onClose={onClose}
      maxWidth="max-w-lg"
      footer={
        <div className="flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onClose} disabled={creating} className="!w-auto px-5">
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" form="add-room-type-form" loading={creating} className="!w-auto px-5">
            Add Room Type
          </PrimaryButton>
        </div>
      }
    >
      <form id="add-room-type-form" onSubmit={handleCreate} className="flex flex-col gap-4">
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
