import { useState } from "react"
import { useNavigate } from "react-router-dom"
import SecondaryButton from "./SecondaryButton"
import { useAuth } from "../lib/AuthContext"

// Signs the user out via the real /api/auth/logout endpoint.
export default function LogoutButton() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [isLoading, setIsLoading] = useState(false)

  const handleLogout = async () => {
    setIsLoading(true)
    await logout()
    setIsLoading(false)
    navigate("/login")
  }

  return (
    <SecondaryButton onClick={handleLogout} disabled={isLoading}>
      {isLoading ? "Signing Out…" : "Sign Out"}
    </SecondaryButton>
  )
}
