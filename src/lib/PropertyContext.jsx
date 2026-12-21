import { createContext, useContext, useEffect, useState, useCallback } from "react"
import { api } from "./api"

const PropertyContext = createContext(null)

// Shared "which property is selected" state — the sidebar switcher
// (PropertySwitcher) and page content (e.g. Property Settings) both read
// from here so they stay in sync without duplicate fetches.
export function PropertyProvider({ children }) {
  const [properties, setProperties] = useState([])
  const [selectedId, setSelectedId] = useState("")
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const { properties } = await api.listProperties()
    setProperties(properties)
    setSelectedId((prev) => (prev && properties.some((p) => p._id === prev) ? prev : (properties[0]?._id ?? "")))
    return properties
  }, [])

  useEffect(() => {
    refresh()
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [refresh])

  const selectedProperty = properties.find((p) => p._id === selectedId) ?? null

  return (
    <PropertyContext.Provider value={{ properties, selectedId, setSelectedId, selectedProperty, loading, refresh }}>
      {children}
    </PropertyContext.Provider>
  )
}

export function useProperty() {
  const ctx = useContext(PropertyContext)
  if (!ctx) throw new Error("useProperty must be used within PropertyProvider")
  return ctx
}
