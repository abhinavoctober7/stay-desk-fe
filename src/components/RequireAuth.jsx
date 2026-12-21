import { Navigate } from "react-router-dom"
import { useAuth } from "../lib/AuthContext"
import Spinner from "./Spinner"

// Gates the authenticated app behind a valid session. Without this, logging
// out (or never logging in) wouldn't actually stop anyone reaching "/".
export default function RequireAuth({ children }) {
  const { status } = useAuth()

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Spinner className="h-6 w-6 text-muted" />
      </div>
    )
  }
  if (status === "unauthenticated") return <Navigate to="/login" replace />
  return children
}
