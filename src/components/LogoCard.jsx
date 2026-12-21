import { useRef, useState } from "react"
import Card from "./Card"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import Spinner from "./Spinner"
import { useUploadLogoMutation, useRemoveLogoMutation } from "../store/apiSlice"

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"

// Property Settings §7 "Branding" (logo half — the primary color half lives
// in propertySettingsFormConfig.js). Upload/remove hit the API immediately,
// like Room Types/Rooms — the logo is a file on disk, not a Property field
// covered by the bundled "Save Changes" action. `logoUrl` comes from the
// parent's getProperty query; upload/remove invalidate that query's tag, so
// the new logo flows back down without this component managing its own copy.
export default function LogoCard({ propertyId, logoUrl }) {
  const fileInputRef = useRef(null)
  const [error, setError] = useState("")
  const [uploadLogo, { isLoading: uploading }] = useUploadLogoMutation()
  const [removeLogo, { isLoading: removing }] = useRemoveLogoMutation()

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = "" // allow re-selecting the same file later
    if (!file) return

    setError("")
    try {
      await uploadLogo({ id: propertyId, file }).unwrap()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRemove = async () => {
    setError("")
    try {
      await removeLogo(propertyId).unwrap()
    } catch (err) {
      setError(err.message)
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
            <SecondaryButton type="button" onClick={() => fileInputRef.current?.click()} loading={uploading} disabled={removing} className="!w-auto px-4">
              {logoUrl ? "Replace Logo" : "Upload Logo"}
            </SecondaryButton>
            {logoUrl && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={removing || uploading}
                className="flex items-center justify-center gap-2 rounded-md px-3 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {removing ? <Spinner className="h-5 w-5" /> : "Remove"}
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
