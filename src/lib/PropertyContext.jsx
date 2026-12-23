import { createContext, useContext, useEffect, useState } from "react"
import { useListPropertiesQuery } from "../store/apiSlice"

const PropertyContext = createContext(null)
const STORAGE_KEY = "stayDesk:selectedPropertyId"

// Shared "which property is selected" state — the sidebar switcher
// (PropertySwitcher) and page content (e.g. Property Settings) both read
// from here so they stay in sync without duplicate fetches. The list itself
// is backed by RTK Query's listProperties cache entry, so any mutation
// elsewhere that invalidates the "Property" tag (e.g. createProperty) keeps
// this in sync automatically.
export function PropertyProvider({ children }) {
  const { data, isLoading, refetch } = useListPropertiesQuery()
  const properties = data?.properties ?? []
  // Seed from the last selection (persisted below) so a hard refresh lands
  // back on the same property instead of always falling back to the first.
  const [selectedId, setSelectedId] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? ""
    } catch {
      return ""
    }
  })

  // Keep the selection valid as the list changes — fall back to the first
  // property only if nothing is selected yet, or the selected one disappeared.
  // Skipped while the first fetch is still in flight: `properties` is `[]`
  // during that window (not yet "the real list"), and validating against it
  // would wrongly treat a persisted selection as gone and reset to the first
  // property before the actual list has even arrived.
  useEffect(() => {
    if (isLoading) return
    setSelectedId((prev) => (prev && properties.some((p) => p._id === prev) ? prev : (properties[0]?._id ?? "")))
  }, [properties, isLoading])

  useEffect(() => {
    if (!selectedId) return
    try {
      localStorage.setItem(STORAGE_KEY, selectedId)
    } catch {
      // ignore — e.g. storage disabled/private browsing
    }
  }, [selectedId])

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
