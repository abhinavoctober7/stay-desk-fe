import { createContext, useContext, useCallback } from "react"
import { useGetMeQuery, useLogoutMutation } from "../store/apiSlice"

const AuthContext = createContext(null)

// Single source of truth for "who's signed in", backed by the session cookie
// (there's no client-stored token — /api/auth/me is the only way to know).
// Backed by RTK Query's getMe cache entry, so any mutation anywhere that
// `invalidatesTags: ["Auth"]` (login/register/logout) refreshes this for
// every component reading useAuth(), not just the one that triggered it.
export function AuthProvider({ children }) {
  const { data, isLoading, refetch } = useGetMeQuery()
  const [logoutTrigger] = useLogoutMutation()

  const status = isLoading ? "loading" : data ? "authenticated" : "unauthenticated"

  const logout = useCallback(async () => {
    try {
      await logoutTrigger().unwrap()
    } catch {
      // best-effort — the cookie is cleared server-side even if this throws
    } finally {
      refetch()
    }
  }, [logoutTrigger, refetch])

  const value = {
    status,
    user: data?.user ?? null,
    tenant: data?.tenant ?? null,
    refresh: refetch,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
