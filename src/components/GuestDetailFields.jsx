import AadhaarScanInput from "./AadhaarScanInput"
import PhoneInput from "./PhoneInput"
import AadhaarNumberInput from "./AadhaarNumberInput"
import { TextInput, TextArea, Field } from "./FormControls"
import DeleteIconButton from "./DeleteIconButton"
import { CheckIcon } from "./icons"

// Matches Form.jsx's ERROR_CLASS — red border + ring, kept local here since
// Create Booking is hand-built JSX rather than the config-driven Form system.
export const ERROR_CLASS = "!border-danger focus:!border-danger focus:!ring-danger/30"
export const ADDRESS_MAX_WORDS = 100

// Truncates to the first `maxWords` words — only touches the text once the
// limit is actually exceeded, so normal typing (including in-progress
// whitespace) is never interfered with.
export function capWords(text, maxWords) {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length <= maxWords) return text
  return words.slice(0, maxWords).join(" ")
}

export function makeEmptyGuest() {
  return { name: "", phone: "", aadhaarNumber: "", address: "", idScanFrontFile: null, idScanBackFile: null }
}

export function hasAnyGuestData(guest) {
  return Boolean(
    guest.name || guest.phone || guest.aadhaarNumber || guest.address || guest.idScanFrontFile || guest.idScanBackFile
  )
}

// Front scan is mandatory (ID proof on file), back is optional, for the
// main guest. Shared by Create Booking's main-guest step and its
// additional-guests step — both collect the same fields for a person, but
// additional guests (`required: false`) are entirely optional: an empty
// field is fine, but whatever IS filled in still has to be well-formed.
export function validateGuestFields(guest, { required = true } = {}) {
  const errors = {}
  if (required && (!guest.name || guest.name.trim().length < 2)) errors.name = "Enter the guest's name."

  if (guest.phone.trim()) {
    if (!/^\d{10}$/.test(guest.phone.trim())) errors.phone = "Enter a valid 10-digit phone number."
  } else if (required) {
    errors.phone = "Enter a valid 10-digit phone number."
  }

  if (guest.aadhaarNumber) {
    if (!/^\d{12}$/.test(guest.aadhaarNumber)) errors.aadhaarNumber = "Enter a valid 12-digit Aadhaar number."
  } else if (required) {
    errors.aadhaarNumber = "Enter a valid 12-digit Aadhaar number."
  }

  if (guest.address && guest.address.trim()) {
    if (guest.address.trim().length < 5) errors.address = "Enter the guest's address."
    else if (guest.address.trim().split(/\s+/).filter(Boolean).length > ADDRESS_MAX_WORDS) {
      errors.address = `Keep the address to ${ADDRESS_MAX_WORDS} words or fewer.`
    }
  } else if (required) {
    errors.address = "Enter the guest's address."
  }

  // Edit Booking pre-fills a row from an already-persisted guest (`_hasExistingScan`)
  // — its Aadhaar scan is already on file, so re-uploading isn't required to save.
  if (required && !guest.idScanFrontFile && !guest._hasExistingScan) {
    errors.idScanFrontFile = "Upload the front side of the Aadhaar card."
  }
  return errors
}

// Fills in whichever fields are still blank from the Aadhaar OCR scan —
// anything the guest already typed in before scanning wins and is left
// untouched, rather than the scan overwriting it.
export function mergeExtractedGuestFields(guest, fields) {
  return {
    ...guest,
    name: guest.name || fields.name || "",
    phone: guest.phone || fields.phone || "",
    aadhaarNumber: guest.aadhaarNumber || fields.aadhaarNumber || "",
    address: guest.address || (fields.address ? capWords(fields.address, ADDRESS_MAX_WORDS) : guest.address) || "",
  }
}

// One guest's full detail set (Aadhaar scans, name, phone, Aadhaar number,
// address) — shared by the Create Booking wizard's main-guest step and its
// additional-guests step, since both collect identical fields.
export default function GuestDetailFields({
  value,
  errors = {},
  onChange,
  onExtracted,
  title,
  onRemove,
  required = true,
  isReturningGuest = false,
  viewOnly = false,
}) {
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border p-3.5">
      {(title || onRemove) && (
        <div className="flex items-center justify-between">
          {title && <p className="text-xs font-medium uppercase tracking-wide text-muted">{title}</p>}
          {onRemove && <DeleteIconButton label="Remove guest" onClick={onRemove} />}
        </div>
      )}

      {isReturningGuest && (
        <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>Returning guest — matched an existing record.</span>
        </div>
      )}

      {!viewOnly && (
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Aadhaar Card Scan (Front)"
            required={required}
            error={errors.idScanFrontFile}
            hint={value._hasExistingScan && !value.idScanFrontFile ? "Already on file — scan only to replace it." : undefined}
          >
            <AadhaarScanInput
              label="Upload Front Side"
              side="front"
              invalid={Boolean(errors.idScanFrontFile)}
              onFileChange={(file) => onChange({ idScanFrontFile: file })}
              onExtracted={onExtracted}
            />
          </Field>
          <Field label="Aadhaar Card Scan (Back)" error={errors.idScanBackFile}>
            <AadhaarScanInput
              label="Upload Back Side"
              side="back"
              invalid={Boolean(errors.idScanBackFile)}
              onFileChange={(file) => onChange({ idScanBackFile: file })}
              onExtracted={onExtracted}
            />
          </Field>
        </div>
      )}
      <Field label="Guest Name" required={required && !viewOnly} error={errors.name}>
        {viewOnly ? (
          <p className="text-[15px] font-medium text-foreground">{value.name || "—"}</p>
        ) : (
          <TextInput
            placeholder="Guest name"
            value={value.name}
            className={errors.name ? ERROR_CLASS : ""}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        )}
      </Field>
      <Field label="Phone Number" required={required && !viewOnly} error={errors.phone}>
        {viewOnly ? (
          <p className="text-[15px] font-medium text-foreground">{value.phone || "—"}</p>
        ) : (
          <PhoneInput value={value.phone} error={Boolean(errors.phone)} onChange={(v) => onChange({ phone: v })} />
        )}
      </Field>
      <Field label="Aadhaar Number" required={required && !viewOnly} error={errors.aadhaarNumber}>
        {viewOnly ? (
          <p className="text-[15px] font-medium text-foreground">{value.aadhaarNumber || "—"}</p>
        ) : (
          <AadhaarNumberInput
            value={value.aadhaarNumber}
            className={errors.aadhaarNumber ? ERROR_CLASS : ""}
            onChange={(v) => onChange({ aadhaarNumber: v })}
          />
        )}
      </Field>
      <Field label="Address" required={required && !viewOnly} error={errors.address}>
        {viewOnly ? (
          <p className="text-[15px] font-medium text-foreground">{value.address || "—"}</p>
        ) : (
          <TextArea
            rows={2}
            placeholder="Address"
            value={value.address}
            className={errors.address ? ERROR_CLASS : ""}
            onChange={(e) => onChange({ address: capWords(e.target.value, ADDRESS_MAX_WORDS) })}
          />
        )}
      </Field>
    </div>
  )
}
