import { useRef, useState } from "react"
import Card from "./Card"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import { api } from "../lib/api"

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"

// Property Settings §7 "Branding" (logo half — the primary color half lives
// in propertySettingsFormConfig.js). Upload/remove hit the API immediately,
// like Room Types/Rooms — the logo is a file on disk, not a Property field
// covered by the bundled "Save Changes" action.
export default function LogoCard({ propertyId, logoUrl, onChange }) {
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState("")

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = "" // allow re-selecting the same file later
    if (!file) return

    setError("")
    setUploading(true)
    try {
      const { property } = await api.uploadLogo(propertyId, file)
      onChange(property.branding?.logoUrl ?? null)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const handleRemove = async () => {
    setError("")
    setRemoving(true)
    try {
      await api.removeLogo(propertyId)
      onChange(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setRemoving(false)
    }
  }

  return (
    <Card title="Logo">
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-nav-surface">
          {logoUrl ? (
            <img src={`${API_BASE_URL}${logoUrl}`} alt="Property logo" className="h-full w-full object-contain" />
          ) : (
            <span className="text-xs text-muted">No logo</span>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex gap-2">
            <SecondaryButton type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="!w-auto px-4">
              {uploading ? "Uploading…" : logoUrl ? "Replace Logo" : "Upload Logo"}
            </SecondaryButton>
            {logoUrl && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={removing}
                className="rounded-md px-3 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {removing ? "Removing…" : "Remove"}
              </button>
            )}
          </div>
          <p className="text-xs text-muted">PNG, JPEG, WebP or SVG. Max 2MB.</p>
          {error && <ErrorMessage message={error} />}
        </div>
      </div>
    </Card>
  )
}
