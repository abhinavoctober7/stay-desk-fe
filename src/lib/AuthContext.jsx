import { createContext, useContext, useEffect, useState, useCallback } from "react"
import { api } from "./api"

const AuthContext = createContext(null)

// Single source of truth for "who's signed in", backed by the session cookie
// (there's no client-stored token — /api/auth/me is the only way to know).
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: "loading", user: null, tenant: null })

  const refresh = useCallback(async () => {
    try {
      const data = await api.me()
      setState({ status: "authenticated", user: data.user, tenant: data.tenant })
    } catch {
      setState({ status: "unauthenticated", user: null, tenant: null })
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const logout = useCallback(async () => {
    await api.logout().catch(() => {})
    setState({ status: "unauthenticated", user: null, tenant: null })
  }, [])

  return <AuthContext.Provider value={{ ...state, refresh, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
