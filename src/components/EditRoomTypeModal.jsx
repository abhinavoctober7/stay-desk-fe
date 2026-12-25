import { useState } from "react"
import Modal from "./Modal"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import { TextInput, Field } from "./FormControls"
import AmenitiesInput from "./AmenitiesInput"
import { useUpdateRoomTypeMutation } from "../store/apiSlice"
import { ROOM_TYPE_ERROR_CLASS as ERROR_CLASS, validateRoomTypeFields } from "../lib/roomTypeValidation"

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
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState("")
  const [updateRoomType, { isLoading: saving }] = useUpdateRoomTypeMutation()

  const handleSave = async (e) => {
    e.preventDefault()
    setError("")
    const errors = validateRoomTypeFields({ name, basePrice, maxOccupancy, maxChildOccupancy })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      await updateRoomType({
        id: roomType._id,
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
