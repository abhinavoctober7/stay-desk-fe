import { useRef, useState } from "react"
import Modal from "./Modal"
import AadhaarScanInput from "./AadhaarScanInput"
import DatePicker from "./DatePicker"
import Dropdown from "./Dropdown"
import PhoneInput from "./PhoneInput"
import AadhaarNumberInput from "./AadhaarNumberInput"
import { TextInput, TextArea, Field, Toggle, CurrencyInput } from "./FormControls"
import DeleteIconButton from "./DeleteIconButton"
import DashedAddButton from "./DashedAddButton"
import ErrorMessage from "./ErrorMessage"
import ConfirmDialog from "./ConfirmDialog"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import { useCreateReservationMutation, useCreateGuestMutation } from "../store/apiSlice"
import { addDays, nightsBetween, toISODate } from "../lib/date"
import { computePricingPreview } from "../lib/gst"

// Matches Form.jsx's ERROR_CLASS — red border + ring, kept local here since
// this modal is hand-built JSX rather than the config-driven Form system.
const ERROR_CLASS = "!border-danger focus:!border-danger focus:!ring-danger/30"
// No back-dated bookings — computed once per modal instance rather than on
// every render, so it doesn't drift mid-edit if the modal's left open
// across midnight.
const TODAY_ISO = toISODate(new Date())
const ADDRESS_MAX_WORDS = 100

// Truncates to the first `maxWords` words — only touches the text once the
// limit is actually exceeded, so normal typing (including in-progress
// whitespace) is never interfered with.
function capWords(text, maxWords) {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length <= maxWords) return text
  return words.slice(0, maxWords).join(" ")
}

function emptyFieldErrors() {
  return { guests: {}, rooms: {}, checkInDate: null, checkOutDate: null }
}

// PRD.md §4.4 "Create new reservations" — guest(s), property/room selection,
// multi-room support, nightly pricing, advance payment. Availability
// conflicts are rejected server-side (the authoritative check); this modal
// doesn't pre-filter rooms by date, it surfaces the server's rejection.
export default function CreateReservationModal({ propertyId, rooms, onCreated, onClose }) {
  const [checkInDate, setCheckInDate] = useState("")
  const [checkOutDate, setCheckOutDate] = useState("")
  const [advancePaid, setAdvancePaid] = useState("")
  const [taxInclusive, setTaxInclusive] = useState(false)
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState(emptyFieldErrors)
  const [createReservation, { isLoading: submitting }] = useCreateReservationMutation()

  const nextRoomRowId = useRef(1)
  const makeEmptyRoomRow = () => ({ id: nextRoomRowId.current++, roomId: "", nightlyRate: "" })
  const [roomRows, setRoomRows] = useState(() => [makeEmptyRoomRow()])
  const [pendingRemoveRoomId, setPendingRemoveRoomId] = useState(null)

  // A booking can carry any number of guests — "+ Add Guest" appends a full
  // set of fields (name/phone/Aadhaar/address/scans), same pattern as
  // "+ Add Room" below. Nothing is created until "Create Booking" is
  // clicked: every row is validated and its Guest record created then, the
  // first becomes the reservation's primary guestId, everyone else rides
  // along as additionalGuestIds. Each row gets a stable `id` (not just its
  // array index) so removing one doesn't misattribute another row's
  // uploaded scan/OCR state — or its field errors — after the array shifts.
  const nextGuestRowId = useRef(1)
  const makeEmptyGuestRow = () => ({
    id: nextGuestRowId.current++,
    name: "",
    phone: "",
    aadhaarNumber: "",
    address: "",
    idScanFrontFile: null,
    idScanBackFile: null,
  })
  const [guestRows, setGuestRows] = useState(() => [makeEmptyGuestRow()])
  const [pendingRemoveGuestId, setPendingRemoveGuestId] = useState(null)
  const [createGuest] = useCreateGuestMutation()

  const clearGuestRowErrors = (id, fields) => {
    setFieldErrors((prev) => {
      if (!prev.guests[id]) return prev
      const rowErrors = { ...prev.guests[id] }
      let changed = false
      for (const name of fields) {
        if (rowErrors[name]) {
          delete rowErrors[name]
          changed = true
        }
      }
      if (!changed) return prev
      return { ...prev, guests: { ...prev.guests, [id]: rowErrors } }
    })
  }

  const updateGuestRow = (id, patch) => {
    setGuestRows((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
    clearGuestRowErrors(id, Object.keys(patch))
  }

  const mergeExtractedFieldsForRow = (id, fields) => {
    setGuestRows((rows) =>
      rows.map((row) =>
        row.id === id
          ? {
              ...row,
              name: fields.name || row.name,
              phone: fields.phone || row.phone,
              aadhaarNumber: fields.aadhaarNumber || row.aadhaarNumber,
              address: fields.address ? capWords(fields.address, ADDRESS_MAX_WORDS) : row.address,
            }
          : row
      )
    )
    clearGuestRowErrors(id, ["name", "phone", "aadhaarNumber", "address"])
  }

  function buildGuestBody(row) {
    const fields = { name: row.name, phone: row.phone, aadhaarNumber: row.aadhaarNumber, address: row.address }
    if (!row.idScanFrontFile && !row.idScanBackFile) return fields
    // A scan file means the request has to go as multipart form data (not
    // JSON) — fetchBaseQuery detects a FormData body and lets the browser
    // set the multipart content-type/boundary itself.
    const body = new FormData()
    Object.entries(fields).forEach(([key, value]) => body.append(key, value))
    if (row.idScanFrontFile) body.append("idScanFront", row.idScanFrontFile)
    if (row.idScanBackFile) body.append("idScanBack", row.idScanBackFile)
    return body
  }

  const roomOptions = rooms.map((room) => ({
    value: room._id,
    label: `${room.roomNumber} · ${room.roomTypeId?.name ?? "Unknown type"}`,
  }))

  const updateRoomRow = (id, patch) => {
    setRoomRows((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
    setFieldErrors((prev) => {
      if (!prev.rooms[id]) return prev
      const rowErrors = { ...prev.rooms[id] }
      let changed = false
      for (const name of Object.keys(patch)) {
        if (rowErrors[name]) {
          delete rowErrors[name]
          changed = true
        }
      }
      if (!changed) return prev
      return { ...prev, rooms: { ...prev.rooms, [id]: rowErrors } }
    })
  }

  const handleRoomSelect = (id, roomId) => {
    const room = rooms.find((r) => r._id === roomId)
    updateRoomRow(id, { roomId, nightlyRate: room?.roomTypeId?.basePrice != null ? String(room.roomTypeId.basePrice) : "" })
  }

  const nights = nightsBetween(checkInDate, checkOutDate)
  const effectiveNights = Math.max(nights, 0)
  const { subtotal, taxAmount, totalAmount } = computePricingPreview(
    roomRows.map((row) => Number(row.nightlyRate) || 0),
    effectiveNights,
    taxInclusive
  )
  const balanceDue = Math.max(0, totalAmount - (advancePaid === "" ? 0 : Number(advancePaid) || 0))

  // Validates everything up front (rather than stopping at the first
  // problem) so every invalid field can show its own red border + message
  // in one pass.
  function validateAll() {
    const guestErrors = {}
    for (const row of guestRows) {
      const rowErrors = {}
      if (!row.name || row.name.trim().length < 2) rowErrors.name = "Enter the guest's name."
      if (!/^\d{10}$/.test(row.phone.trim())) rowErrors.phone = "Enter a valid 10-digit phone number."
      if (!/^\d{12}$/.test(row.aadhaarNumber)) rowErrors.aadhaarNumber = "Enter a valid 12-digit Aadhaar number."
      if (!row.address || row.address.trim().length < 5) rowErrors.address = "Enter the guest's address."
      else if (row.address.trim().split(/\s+/).filter(Boolean).length > ADDRESS_MAX_WORDS) {
        rowErrors.address = `Keep the address to ${ADDRESS_MAX_WORDS} words or fewer.`
      }
      if (!row.idScanFrontFile) rowErrors.idScanFrontFile = "Upload the front side of the Aadhaar card."
      if (!row.idScanBackFile) rowErrors.idScanBackFile = "Upload the back side of the Aadhaar card."
      if (Object.keys(rowErrors).length > 0) guestErrors[row.id] = rowErrors
    }

    const roomErrors = {}
    for (const row of roomRows) {
      const rowErrors = {}
      if (!row.roomId) rowErrors.roomId = "Select a room."
      const rate = Number(row.nightlyRate)
      if (row.nightlyRate === "" || !Number.isFinite(rate) || rate < 0) rowErrors.nightlyRate = "Enter a valid rate."
      if (Object.keys(rowErrors).length > 0) roomErrors[row.id] = rowErrors
    }

    let checkInDateError = null
    let checkOutDateError = null
    if (!checkInDate) checkInDateError = "Select a check-in date."
    else if (checkInDate < TODAY_ISO) checkInDateError = "Can't be in the past."
    if (!checkOutDate) checkOutDateError = "Select a check-out date."
    if (checkInDate && checkOutDate && nights < 1) checkOutDateError = "Must be after check-in date."

    const next = { guests: guestErrors, rooms: roomErrors, checkInDate: checkInDateError, checkOutDate: checkOutDateError }
    const hasAnyError =
      Object.keys(guestErrors).length > 0 ||
      Object.keys(roomErrors).length > 0 ||
      Boolean(checkInDateError) ||
      Boolean(checkOutDateError)

    return { next, hasAnyError }
  }

  const handleSubmit = async () => {
    setError("")
    const { next, hasAnyError } = validateAll()
    setFieldErrors(next)
    if (hasAnyError) return

    const guestIds = []
    try {
      for (const row of guestRows) {
        const { guest: created } = await createGuest(buildGuestBody(row)).unwrap()
        guestIds.push(created._id)
      }
    } catch (err) {
      setError(err.message)
      return
    }

    const [guestId, ...additionalGuestIds] = guestIds

    try {
      const { reservation } = await createReservation({
        propertyId,
        guestId,
        additionalGuestIds,
        checkInDate,
        checkOutDate,
        rooms: roomRows.map((row) => ({ roomId: row.roomId, nightlyRate: Number(row.nightlyRate) })),
        advancePaid: advancePaid === "" ? 0 : Number(advancePaid),
        taxInclusive,
      }).unwrap()
      onCreated(reservation)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal
      title="New Booking"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm leading-tight">
            <p className="font-semibold text-foreground">
              ₹{balanceDue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}{" "}
              <span className="font-normal text-muted">(Due)</span>
            </p>
            <p className="text-xs text-muted">
              of ₹{totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })} (inc. ₹
              {taxAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })} tax)
            </p>
          </div>
          <div className="flex shrink-0 gap-3">
            <SecondaryButton type="button" onClick={onClose} className="!w-auto px-5">
              Cancel
            </SecondaryButton>
            <PrimaryButton type="button" onClick={handleSubmit} loading={submitting} className="!w-auto px-5">
              Create Booking
            </PrimaryButton>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Guests" required>
          <div className="flex flex-col gap-3">
            {guestRows.map((row, index) => {
              const rowErrors = fieldErrors.guests[row.id] ?? {}
              return (
                <div key={row.id} className="flex flex-col gap-3 rounded-md border border-border p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">Guest {index + 1}</p>
                    {guestRows.length > 1 && (
                      <DeleteIconButton label="Remove guest" onClick={() => setPendingRemoveGuestId(row.id)} />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Aadhaar Card Scan (Front)" required error={rowErrors.idScanFrontFile}>
                      <AadhaarScanInput
                        label="Upload Front Side"
                        side="front"
                        invalid={Boolean(rowErrors.idScanFrontFile)}
                        onFileChange={(file) => updateGuestRow(row.id, { idScanFrontFile: file })}
                        onExtracted={(fields) => mergeExtractedFieldsForRow(row.id, fields)}
                      />
                    </Field>
                    <Field label="Aadhaar Card Scan (Back)" required error={rowErrors.idScanBackFile}>
                      <AadhaarScanInput
                        label="Upload Back Side"
                        side="back"
                        invalid={Boolean(rowErrors.idScanBackFile)}
                        onFileChange={(file) => updateGuestRow(row.id, { idScanBackFile: file })}
                        onExtracted={(fields) => mergeExtractedFieldsForRow(row.id, fields)}
                      />
                    </Field>
                  </div>
                  <Field label="Guest Name" required error={rowErrors.name}>
                    <TextInput
                      placeholder="Guest name"
                      value={row.name}
                      className={rowErrors.name ? ERROR_CLASS : ""}
                      onChange={(e) => updateGuestRow(row.id, { name: e.target.value })}
                    />
                  </Field>
                  <Field label="Phone Number" required error={rowErrors.phone}>
                    <PhoneInput
                      value={row.phone}
                      error={Boolean(rowErrors.phone)}
                      onChange={(value) => updateGuestRow(row.id, { phone: value })}
                    />
                  </Field>
                  <Field label="Aadhaar Number" required error={rowErrors.aadhaarNumber}>
                    <AadhaarNumberInput
                      value={row.aadhaarNumber}
                      className={rowErrors.aadhaarNumber ? ERROR_CLASS : ""}
                      onChange={(value) => updateGuestRow(row.id, { aadhaarNumber: value })}
                    />
                  </Field>
                  <Field label="Address" required hint="Max 100 words." error={rowErrors.address}>
                    <TextArea
                      rows={2}
                      placeholder="Address"
                      value={row.address}
                      className={rowErrors.address ? ERROR_CLASS : ""}
                      onChange={(e) => updateGuestRow(row.id, { address: capWords(e.target.value, ADDRESS_MAX_WORDS) })}
                    />
                  </Field>
                </div>
              )
            })}
            <DashedAddButton onClick={() => setGuestRows((rows) => [...rows, makeEmptyGuestRow()])}>
              + Add Guest
            </DashedAddButton>
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Check-in Date" required error={fieldErrors.checkInDate}>
            <DatePicker
              value={checkInDate}
              error={Boolean(fieldErrors.checkInDate)}
              minDateIso={TODAY_ISO}
              onChange={(iso) => {
                setCheckInDate(iso)
                if (checkOutDate && checkOutDate <= iso) setCheckOutDate(addDays(iso, 1))
                setFieldErrors((prev) => (prev.checkInDate ? { ...prev, checkInDate: null } : prev))
              }}
            />
          </Field>
          <Field label="Check-out Date" required error={fieldErrors.checkOutDate}>
            <DatePicker
              value={checkOutDate}
              error={Boolean(fieldErrors.checkOutDate)}
              minDateIso={checkInDate ? addDays(checkInDate, 1) : TODAY_ISO}
              onChange={(iso) => {
                setCheckOutDate(iso)
                setFieldErrors((prev) => (prev.checkOutDate ? { ...prev, checkOutDate: null } : prev))
              }}
            />
          </Field>
        </div>

        <Field label="Rooms" required>
          <div className="flex flex-col gap-2.5">
            {roomRows.map((row, index) => {
              const rowErrors = fieldErrors.rooms[row.id] ?? {}
              return (
                <div key={row.id} className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <Dropdown
                      value={row.roomId}
                      onChange={(v) => handleRoomSelect(row.id, v)}
                      options={roomOptions}
                      placeholder="Select room"
                      error={Boolean(rowErrors.roomId)}
                    />
                    {rowErrors.roomId && <p className="mt-1.5 text-xs text-danger">{rowErrors.roomId}</p>}
                  </div>
                  <div className="w-32 shrink-0">
                    <CurrencyInput
                      min="0"
                      placeholder="Rate"
                      value={row.nightlyRate}
                      className={rowErrors.nightlyRate ? ERROR_CLASS : ""}
                      onChange={(e) => updateRoomRow(row.id, { nightlyRate: e.target.value })}
                    />
                    {rowErrors.nightlyRate && <p className="mt-1.5 text-xs text-danger">{rowErrors.nightlyRate}</p>}
                  </div>
                  {roomRows.length > 1 && (
                    <DeleteIconButton label="Remove room" onClick={() => setPendingRemoveRoomId(row.id)} />
                  )}
                </div>
              )
            })}
            <DashedAddButton onClick={() => setRoomRows((rows) => [...rows, makeEmptyRoomRow()])}>+ Add Room</DashedAddButton>
          </div>
        </Field>

        <Toggle
          label="Tax Inclusive"
          checked={taxInclusive}
          onChange={(e) => setTaxInclusive(e.target.checked)}
        />

        {nights > 0 && (
          <div className="flex flex-col gap-1 rounded-md border border-border bg-nav-surface px-3.5 py-3 text-sm">
            <div className="flex justify-between text-tertiary">
              <span>Subtotal ({nights} night{nights !== 1 ? "s" : ""})</span>
              <span>₹{subtotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-tertiary">
              <span>CGST</span>
              <span>₹{(taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-tertiary">
              <span>SGST</span>
              <span>₹{(taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-1 font-medium text-foreground">
              <span>Total</span>
              <span>₹{totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-label">Advance Paid</p>
            <p className="mt-1.5 text-xs text-muted">Optional — amount collected upfront.</p>
          </div>
          <div className="w-40 shrink-0">
            <CurrencyInput min="0" placeholder="0" value={advancePaid} onChange={(e) => setAdvancePaid(e.target.value)} />
          </div>
        </div>

        {error && <ErrorMessage message={error} />}
      </div>

      {pendingRemoveRoomId != null && (
        <ConfirmDialog
          title="Remove room?"
          message="Remove this room from the reservation?"
          confirmLabel="Remove"
          onCancel={() => setPendingRemoveRoomId(null)}
          onConfirm={() => {
            setRoomRows((rows) => rows.filter((row) => row.id !== pendingRemoveRoomId))
            setFieldErrors((prev) => {
              if (!prev.rooms[pendingRemoveRoomId]) return prev
              const { [pendingRemoveRoomId]: _removed, ...rest } = prev.rooms
              return { ...prev, rooms: rest }
            })
            setPendingRemoveRoomId(null)
          }}
        />
      )}

      {pendingRemoveGuestId != null && (
        <ConfirmDialog
          title="Remove guest?"
          message="Remove this guest from the booking?"
          confirmLabel="Remove"
          onCancel={() => setPendingRemoveGuestId(null)}
          onConfirm={() => {
            setGuestRows((rows) => rows.filter((row) => row.id !== pendingRemoveGuestId))
            setFieldErrors((prev) => {
              if (!prev.guests[pendingRemoveGuestId]) return prev
              const { [pendingRemoveGuestId]: _removed, ...rest } = prev.guests
              return { ...prev, guests: rest }
            })
            setPendingRemoveGuestId(null)
          }}
        />
      )}
    </Modal>
  )
}
