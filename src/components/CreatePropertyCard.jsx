import { useState } from "react"
import Card from "./Card"
import PrimaryButton from "./PrimaryButton"
import ErrorMessage from "./ErrorMessage"
import { TextInput } from "./FormControls"
import { api } from "../lib/api"

// The empty-state form shown when a tenant has no properties yet — only
// collects a name; everything else is filled in via Property Settings
// afterward (PRD.md §6 Workflow 1). `onCreated(propertyId)` fires after a
// successful create so the parent can refresh its property list and select it.
export default function CreatePropertyCard({ onCreated }) {
  const [name, setName] = useState("")
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState("")

  const handleCreate = async (e) => {
    e.preventDefault()
    setError("")
    if (!name || name.trim().length < 2) {
      setError("Enter a valid property name.")
      return
    }
    setCreating(true)
    try {
      const { property } = await api.createProperty({ name: name.trim() })
      setName("")
      await onCreated(property.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <Card title="Create Your First Property">
      <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:max-w-md">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-label">Property Name</label>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="ABC Hotel" />
        </div>
        <ErrorMessage message={error} />
        <PrimaryButton type="submit" disabled={creating} className="sm:w-48">
          {creating ? "Creating…" : "Create Property"}
        </PrimaryButton>
      </form>
    </Card>
  )
}
