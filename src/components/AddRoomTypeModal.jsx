import { useState } from "react"
import Modal from "./Modal"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import { TextInput, Field } from "./FormControls"
import AmenitiesInput from "./AmenitiesInput"
import { useCreateRoomTypeMutation } from "../store/apiSlice"
import { ROOM_TYPE_ERROR_CLASS as ERROR_CLASS, validateRoomTypeFields } from "../lib/roomTypeValidation"

// "+ Add Room Type" as a modal (Property Settings §6) instead of an always-
// visible inline form — same shape as CreatePropertyModal.
export default function AddRoomTypeModal({ propertyId, onClose }) {
  const [name, setName] = useState("")
  const [basePrice, setBasePrice] = useState("")
  const [maxOccupancy, setMaxOccupancy] = useState("")
  const [maxChildOccupancy, setMaxChildOccupancy] = useState("")
  const [amenities, setAmenities] = useState([])
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState("")
  const [createRoomType, { isLoading: creating }] = useCreateRoomTypeMutation()

  const handleCreate = async (e) => {
    e.preventDefault()
    setError("")
    const errors = validateRoomTypeFields({ name, basePrice, maxOccupancy, maxChildOccupancy })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      await createRoomType({
        propertyId,
        name: name.trim(),
        basePrice: Number(basePrice),
        maxOccupancy: Number(maxOccupancy),
        maxChildOccupancy: Number(maxChildOccupancy),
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
        <Field label="Name" required error={fieldErrors.name}>
          <TextInput
            value={name}
            className={fieldErrors.name ? ERROR_CLASS : ""}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (e.g. Deluxe)"
            autoFocus
          />
        </Field>

        <Field label="Base Price" required error={fieldErrors.basePrice}>
          <TextInput
            type="number"
            min="0"
            value={basePrice}
            className={fieldErrors.basePrice ? ERROR_CLASS : ""}
            onChange={(e) => setBasePrice(e.target.value)}
            placeholder="Base price"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Max Occupancy" required error={fieldErrors.maxOccupancy}>
            <TextInput
              type="number"
              min="1"
              value={maxOccupancy}
              className={fieldErrors.maxOccupancy ? ERROR_CLASS : ""}
              onChange={(e) => setMaxOccupancy(e.target.value)}
              placeholder="Max occupancy"
            />
          </Field>
          <Field label="Max Children" required error={fieldErrors.maxChildOccupancy}>
            <TextInput
              type="number"
              min="0"
              value={maxChildOccupancy}
              className={fieldErrors.maxChildOccupancy ? ERROR_CLASS : ""}
              onChange={(e) => setMaxChildOccupancy(e.target.value)}
              placeholder="Max children"
            />
          </Field>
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
