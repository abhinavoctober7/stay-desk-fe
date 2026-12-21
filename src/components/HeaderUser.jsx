import Avatar from "./Avatar"
import { useAuth } from "../lib/AuthContext"

// Signed-in identity for the top-right of the header: name + role on the left,
// avatar on the right. Backed by the real session (AuthContext -> /api/auth/me).
export default function HeaderUser() {
  const { user } = useAuth()
  if (!user) return null

  const displayName = user.name || `+91 ${user.phone}`
  const roleLabel = user.roles?.[0] || "Member"

  return (
    <div className="flex items-center gap-2.5">
      <div className="flex flex-col items-end leading-tight">
        <span className="text-sm font-medium text-foreground">{displayName}</span>
        <span className="text-xs font-medium text-accent">{roleLabel}</span>
      </div>
      <Avatar name={user.name || ""} />
    </div>
  )
}
