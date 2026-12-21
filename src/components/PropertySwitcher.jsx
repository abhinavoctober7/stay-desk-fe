import { useProperty } from "../lib/PropertyContext"
import Dropdown from "./Dropdown"

// Property switcher — reads shared state from PropertyContext so the
// selection stays in sync with whatever page is open (e.g. Property Settings).
export default function PropertySwitcher() {
  const { properties, selectedId, setSelectedId, loading } = useProperty()

  if (loading) return null

  if (properties.length === 0) {
    return <span className="text-sm text-muted">No properties yet</span>
  }

  return (
    <Dropdown
      value={selectedId}
      onChange={setSelectedId}
      options={properties.map((property) => ({ value: property._id, label: property.name }))}
      placement="top"
    />
  )
}
