import { useState } from "react"
import { useProperty } from "../lib/PropertyContext"
import Dropdown from "./Dropdown"
import CreatePropertyModal from "./CreatePropertyModal"
import { PlusIcon } from "./icons"

// Property switcher — reads shared state from PropertyContext so the
// selection stays in sync with whatever page is open (e.g. Property Settings).
// "+ Add Property" (in the dropdown footer, or standalone when there's
// nothing to switch between yet) opens CreatePropertyModal from anywhere in
// the app, not just Property Settings' empty state.
export default function PropertySwitcher() {
  const { properties, selectedId, setSelectedId, loading, refresh } = useProperty()
  const [showCreateModal, setShowCreateModal] = useState(false)

  const handleCreated = async (propertyId) => {
    await refresh()
    setSelectedId(propertyId)
    setShowCreateModal(false)
  }

  if (loading) return null

  if (properties.length === 0) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border-strong py-2 text-sm font-medium text-tertiary transition hover:border-accent hover:text-foreground"
        >
          <PlusIcon className="h-4 w-4" />
          Add Property
        </button>
        {showCreateModal && <CreatePropertyModal onClose={() => setShowCreateModal(false)} onCreated={handleCreated} />}
      </>
    )
  }

  return (
    <>
      <Dropdown
        value={selectedId}
        onChange={setSelectedId}
        options={properties.map((property) => ({ value: property._id, label: property.name }))}
        placement="top"
        footer={(close) => (
          <button
            type="button"
            onClick={() => {
              close()
              setShowCreateModal(true)
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-accent transition hover:bg-foreground/5"
          >
            <PlusIcon className="h-4 w-4" />
            Add Property
          </button>
        )}
      />
      {showCreateModal && <CreatePropertyModal onClose={() => setShowCreateModal(false)} onCreated={handleCreated} />}
    </>
  )
}
