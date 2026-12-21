import { createContext, useContext, useEffect, useState } from "react"
import { useListPropertiesQuery } from "../store/apiSlice"

const PropertyContext = createContext(null)

// Shared "which property is selected" state — the sidebar switcher
// (PropertySwitcher) and page content (e.g. Property Settings) both read
// from here so they stay in sync without duplicate fetches. The list itself
// is backed by RTK Query's listProperties cache entry, so any mutation
// elsewhere that invalidates the "Property" tag (e.g. createProperty) keeps
// this in sync automatically.
export function PropertyProvider({ children }) {
  const { data, isLoading, refetch } = useListPropertiesQuery()
  const properties = data?.properties ?? []
  const [selectedId, setSelectedId] = useState("")

  // Keep the selection valid as the list changes — fall back to the first
  // property if nothing is selected yet, or the selected one disappeared.
  useEffect(() => {
    setSelectedId((prev) => (prev && properties.some((p) => p._id === prev) ? prev : (properties[0]?._id ?? "")))
  }, [properties])

  const selectedProperty = properties.find((p) => p._id === selectedId) ?? null

  return (
    <PropertyContext.Provider
      value={{ properties, selectedId, setSelectedId, selectedProperty, loading: isLoading, refresh: refetch }}
    >
      {children}
    </PropertyContext.Provider>
  )
}

export function useProperty() {
  const ctx = useContext(PropertyContext)
  if (!ctx) throw new Error("useProperty must be used within PropertyProvider")
  return ctx
}
