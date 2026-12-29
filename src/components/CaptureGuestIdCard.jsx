import { useState } from "react"
import AadhaarScanInput from "./AadhaarScanInput"
import AadhaarNumberInput from "./AadhaarNumberInput"
import ErrorMessage from "./ErrorMessage"
import PrimaryButton from "./PrimaryButton"
import { Field } from "./FormControls"
import { CheckIcon } from "./icons"
import { useAddGuestDocumentMutation } from "../store/apiSlice"

// Guest Check-in's ID-capture step (PRD.md §4.5 "capture guest
// identification details"). Only relevant for a guest who already exists
// (every reservation's guest does) but has no Aadhaar scan on file yet —
// Create Booking's own Aadhaar step only ever runs for a BRAND NEW guest, so
// a booking made without a scan (or an older one, pre-dating this feature)
// needs a separate path to attach one. Reuses AadhaarScanInput/
// AadhaarNumberInput as-is — same OCR-extract-then-verify flow as Create
// Booking, just posting to the existing guest instead of a new one.
// Soft guard only: this never blocks Check In, it's just a nudge — matches
// how hotels actually operate (some guests just don't have ID on them yet).
export default function CaptureGuestIdCard({ guest }) {
  const hasAadhaar = guest.documents?.some((d) => d.type === "aadhaar")
  const [capturing, setCapturing] = useState(false)
  const [aadhaarNumber, setAadhaarNumber] = useState("")
  const [frontFile, setFrontFile] = useState(null)
  const [backFile, setBackFile] = useState(null)
  const [error, setError] = useState("")
  const [addGuestDocument, { isLoading: saving }] = useAddGuestDocumentMutation()

  if (hasAadhaar && !capturing) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3.5 py-2.5 text-sm text-success">
        <CheckIcon className="h-4 w-4 shrink-0" />
        <span>ID on file.</span>
      </div>
    )
  }

  const handleSave = async () => {
    setError("")
    if (!frontFile && !backFile) return setError("Attach at least one scan image.")
    if (!/^\d{12}$/.test(aadhaarNumber)) return setError("Enter a valid 12-digit Aadhaar number.")

    const formData = new FormData()
    formData.append("aadhaarNumber", aadhaarNumber)
    if (frontFile) formData.append("idScanFront", frontFile)
    if (backFile) formData.append("idScanBack", backFile)

    try {
      await addGuestDocument({ id: guest._id, formData }).unwrap()
      setCapturing(false)
      setAadhaarNumber("")
      setFrontFile(null)
      setBackFile(null)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border border-warning/30 bg-warning/10 px-3.5 py-3">
      <p className="text-sm text-warning">No ID on file for this guest.</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Aadhaar Card Scan (Front)">
          <AadhaarScanInput
            label="Upload Front Side"
            side="front"
            onFileChange={setFrontFile}
            onExtracted={(fields) => {
              if (fields.aadhaarNumber) setAadhaarNumber((v) => v || fields.aadhaarNumber)
            }}
          />
        </Field>
        <Field label="Aadhaar Card Scan (Back)">
          <AadhaarScanInput
            label="Upload Back Side"
            side="back"
            onFileChange={setBackFile}
            onExtracted={(fields) => {
              if (fields.aadhaarNumber) setAadhaarNumber((v) => v || fields.aadhaarNumber)
            }}
          />
        </Field>
      </div>
      <Field label="Aadhaar Number">
        <AadhaarNumberInput value={aadhaarNumber} onChange={setAadhaarNumber} />
      </Field>
      {error && <ErrorMessage message={error} />}
      <div>
        <PrimaryButton type="button" onClick={handleSave} loading={saving} className="!w-auto px-4">
          Save ID
        </PrimaryButton>
      </div>
    </div>
  )
}
