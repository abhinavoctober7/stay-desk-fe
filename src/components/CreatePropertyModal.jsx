import { useState } from "react"
import Modal from "./Modal"
import PrimaryButton from "./PrimaryButton"
import ErrorMessage from "./ErrorMessage"
import { TextInput } from "./FormControls"
import { useCreatePropertyMutation } from "../store/apiSlice"

// Same create-property flow as CreatePropertyCard (the no-properties-yet
// empty state), as a modal instead — triggered from the sidebar's "+ Add
// Property" so a tenant can add another property from anywhere, not just
// Property Settings. `onCreated(propertyId)` fires after a successful create.
export default function CreatePropertyModal({ onClose, onCreated }) {
  const [name, setName] = useState("")
  const [error, setError] = useState("")
  const [createProperty, { isLoading: creating }] = useCreatePropertyMutation()

  const handleCreate = async (e) => {
    e.preventDefault()
    setError("")
    if (!name || name.trim().length < 2) {
      setError("Enter a valid property name.")
      return
    }
    try {
      const { property } = await createProperty({ name: name.trim() }).unwrap()
      await onCreated(property.id)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title="Add Property" onClose={onClose} maxWidth="max-w-sm">
      <form onSubmit={handleCreate} className="flex flex-col gap-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-label">Property Name</label>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="ABC Hotel" autoFocus />
        </div>
        <ErrorMessage message={error} />
        <PrimaryButton type="submit" loading={creating}>
          Create Property
        </PrimaryButton>
      </form>
    </Modal>
  )
}
