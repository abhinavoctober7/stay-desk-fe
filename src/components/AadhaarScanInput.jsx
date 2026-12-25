import { useRef, useState } from "react"
import { recognize } from "tesseract.js"
import { UploadIcon, CloseIcon } from "./icons"
import Spinner from "./Spinner"
import { parseAadhaarText } from "../lib/parseAadhaarText"

// Upload + autofetch for a guest's Aadhaar card scan — runs OCR entirely
// client-side (tesseract.js, no external service) and hands best-effort
// extracted fields back to the caller, which pre-fills an editable form
// (extraction is heuristic, never treated as authoritative). The raw file
// is handed back separately via `onFileChange` so the caller can upload it
// alongside the rest of the guest form on submit.
export default function AadhaarScanInput({ onExtracted, onFileChange, label = "Upload Aadhaar Card Scan" }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState("")
  const [autofetched, setAutofetched] = useState(false)

  const handleFile = async (file) => {
    if (!file) return
    setError("")
    setAutofetched(false)
    setPreview(URL.createObjectURL(file))
    onFileChange(file)

    setScanning(true)
    setProgress(0)
    try {
      const { data } = await recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") setProgress(Math.round((m.progress ?? 0) * 100))
        },
      })
      const extracted = parseAadhaarText(data.text)
      onExtracted(extracted)
      setAutofetched(true)
    } catch {
      setError("Couldn't read this scan automatically — enter the details manually below.")
    } finally {
      setScanning(false)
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
          className="flex items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 py-2.5 text-sm font-medium text-tertiary transition hover:border-border-hover hover:text-foreground"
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
                <Spinner className="h-4 w-4" /> Scanning… {progress > 0 ? `${progress}%` : ""}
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
            className="shrink-0 rounded-md p-1 text-muted transition hover:bg-white/5 hover:text-foreground"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
}
