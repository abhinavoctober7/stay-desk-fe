import { useRef, useState } from "react"
import { UploadIcon, CloseIcon } from "./icons"
import Spinner from "./Spinner"
import { useScanAadhaarImageMutation } from "../store/apiSlice"

// Upload + autofetch for a guest's Aadhaar card scan. The image is sent to
// the backend, which calls OpenAI (GPT-4o Vision) to extract the printed
// fields — nothing runs client-side. Extraction is
// still best-effort (image quality, angle, etc.), so every field stays
// editable in the form afterward. The raw file is handed back separately via
// `onFileChange` so the caller can upload it alongside the rest of the guest
// form on final submit.
export default function AadhaarScanInput({ onExtracted, onFileChange, label = "Upload Aadhaar Card Scan", side, invalid = false }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState("")
  const [autofetched, setAutofetched] = useState(false)
  const [scanAadhaarImage, { isLoading: scanning }] = useScanAadhaarImageMutation()

  const handleFile = async (file) => {
    if (!file) return
    setError("")
    setAutofetched(false)
    setPreview(URL.createObjectURL(file))
    onFileChange(file)

    const body = new FormData()
    body.append("image", file)
    if (side) body.append("side", side)

    try {
      const { fields } = await scanAadhaarImage(body).unwrap()
      onExtracted(fields)
      setAutofetched(true)
    } catch (err) {
      setError(err.message || "Couldn't read this scan automatically — enter the details manually below.")
    }
  }

  const handleClear = () => {
    setPreview(null)
    setError("")
    setAutofetched(false)
    onFileChange(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />

      {!preview ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`flex items-center justify-center gap-2 rounded-md border border-dashed px-3 py-2.5 text-sm font-medium transition ${
            invalid
              ? "border-danger text-danger hover:border-danger"
              : "border-border text-tertiary hover:border-border-hover hover:text-foreground"
          }`}
        >
          <UploadIcon className="h-4 w-4" />
          {label}
        </button>
      ) : (
        <div className="flex items-center gap-3 rounded-md border border-border bg-nav-surface px-3 py-2.5">
          <img src={preview} alt="Aadhaar scan preview" className="h-12 w-12 shrink-0 rounded object-cover" />
          <div className="min-w-0 flex-1 text-sm">
            {scanning ? (
              <span className="flex items-center gap-2 text-tertiary">
                <Spinner className="h-4 w-4" /> Scanning…
              </span>
            ) : autofetched ? (
              <span className="text-success">Details auto-filled below — please verify.</span>
            ) : (
              <span className="text-tertiary">Scan attached.</span>
            )}
          </div>
          <button
            type="button"
            onClick={handleClear}
            aria-label="Remove scan"
            className="shrink-0 rounded-md p-1 text-muted transition hover:bg-foreground/5 hover:text-foreground"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
}
