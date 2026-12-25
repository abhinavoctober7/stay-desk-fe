import { useState } from "react"
import Modal from "./Modal"
import AadhaarScanInput from "./AadhaarScanInput"
import DatePicker from "./DatePicker"
import Dropdown from "./Dropdown"
import { TextInput, TextArea, Field, Toggle } from "./FormControls"
import DeleteIconButton from "./DeleteIconButton"
import DashedAddButton from "./DashedAddButton"
import ErrorMessage from "./ErrorMessage"
import ConfirmDialog from "./ConfirmDialog"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import { useCreateReservationMutation, useCreateGuestMutation } from "../store/apiSlice"
import { addDays, nightsBetween } from "../lib/date"
import { computePricingPreview } from "../lib/gst"

function emptyRow() {
  return { roomId: "", nightlyRate: "" }
}

function emptyNewGuest() {
  return { name: "", phone: "", aadhaarNumber: "", address: "" }
}

// PRD.md §4.4 "Create new reservations" — guest, property/room selection,
// multi-room support, nightly pricing, advance payment. Availability
// conflicts are rejected server-side (the authoritative check); this modal
// doesn't pre-filter rooms by date, it surfaces the server's rejection.
export default function CreateReservationModal({ propertyId, rooms, onCreated, onClose }) {
  const [checkInDate, setCheckInDate] = useState("")
  const [checkOutDate, setCheckOutDate] = useState("")
  const [roomRows, setRoomRows] = useState([emptyRow()])
  const [advancePaid, setAdvancePaid] = useState("")
  const [taxInclusive, setTaxInclusive] = useState(false)
  const [error, setError] = useState("")
  const [pendingRemoveIndex, setPendingRemoveIndex] = useState(null)
  const [createReservation, { isLoading: submitting }] = useCreateReservationMutation()

  // Guest fields are entered directly here (no search/select step). Either
  // click "Add Guest" to save it explicitly ahead of time, or just fill the
  // fields and submit — "Create Booking" creates the guest inline if none
  // was saved yet. Aadhaar scans come as a front (photo/name/DOB) and back
  // (address/QR) pair, so both are accepted and OCR'd independently;
  // whichever side actually contains a given field fills it in.
  const [newGuest, setNewGuest] = useState(emptyNewGuest())
  const [idScanFrontFile, setIdScanFrontFile] = useState(null)
  const [idScanBackFile, setIdScanBackFile] = useState(null)
  const [createGuest, { isLoading: creatingGuest }] = useCreateGuestMutation()

  // Set once "Add Guest" succeeds; cleared by any further edit to the guest
  // fields so a stale guestId never gets submitted for an edited form.
  const [createdGuestId, setCreatedGuestId] = useState(null)
  const [addGuestError, setAddGuestError] = useState("")

  const updateGuestField = (patch) => {
    setNewGuest((g) => ({ ...g, ...patch }))
    setCreatedGuestId(null)
  }

  const mergeExtractedFields = (fields) => {
    setNewGuest((g) => ({
      ...g,
      name: fields.name || g.name,
      phone: fields.phone || g.phone,
      aadhaarNumber: fields.aadhaarNumber || g.aadhaarNumber,
      address: fields.address || g.address,
    }))
    setCreatedGuestId(null)
  }

  function validateGuestFields() {
    if (!newGuest.name || newGuest.name.trim().length < 2) return "Enter the guest's name."
    if (!/^\d{10}$/.test(newGuest.phone.trim())) return "Enter a valid 10-digit phone number."
    if (!/^\d{4}\s?\d{4}\s?\d{4}$/.test(newGuest.aadhaarNumber.trim())) return "Enter a valid 12-digit Aadhaar number."
    if (!newGuest.address || newGuest.address.trim().length < 5) return "Enter the guest's address."
    return null
  }

  function buildGuestBody() {
    if (!idScanFrontFile && !idScanBackFile) return newGuest
    // A scan file means the request has to go as multipart form data (not
    // JSON) — fetchBaseQuery detects a FormData body and lets the browser
    // set the multipart content-type/boundary itself.
    const body = new FormData()
    Object.entries(newGuest).forEach(([key, value]) => body.append(key, value))
    if (idScanFrontFile) body.append("idScanFront", idScanFrontFile)
    if (idScanBackFile) body.append("idScanBack", idScanBackFile)
    return body
  }

  const handleAddGuest = async () => {
    setAddGuestError("")
    const validationError = validateGuestFields()
    if (validationError) return setAddGuestError(validationError)

    try {
      const { guest: created } = await createGuest(buildGuestBody()).unwrap()
      setCreatedGuestId(created._id)
    } catch (err) {
      setAddGuestError(err.message)
    }
  }

  const roomOptions = rooms.map((room) => ({
    value: room._id,
    label: `${room.roomNumber} · ${room.roomTypeId?.name ?? "Unknown type"}`,
  }))

  const updateRow = (index, patch) => {
    setRoomRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  const handleRoomSelect = (index, roomId) => {
    const room = rooms.find((r) => r._id === roomId)
    updateRow(index, { roomId, nightlyRate: room?.roomTypeId?.basePrice != null ? String(room.roomTypeId.basePrice) : "" })
  }

  const nights = nightsBetween(checkInDate, checkOutDate)
  const effectiveNights = Math.max(nights, 0)
  const { subtotal, taxAmount, totalAmount } = computePricingPreview(
    roomRows.map((row) => Number(row.nightlyRate) || 0),
    effectiveNights,
    taxInclusive
  )
  const balanceDue = Math.max(0, totalAmount - (advancePaid === "" ? 0 : Number(advancePaid) || 0))

  const handleSubmit = async () => {
    setError("")
    const guestValidationError = validateGuestFields()
    if (guestValidationError) return setError(guestValidationError)
    if (!checkInDate || !checkOutDate) return setError("Select check-in and check-out dates.")
    if (nights < 1) return setError("Check-out date must be after check-in date.")
    if (roomRows.some((row) => !row.roomId)) return setError("Select a room for every row.")
    if (roomRows.some((row) => row.nightlyRate === "" || Number(row.nightlyRate) < 0)) {
      return setError("Enter a valid nightly rate for every room.")
    }

    let guestId = createdGuestId
    if (!guestId) {
      try {
        const { guest: created } = await createGuest(buildGuestBody()).unwrap()
        guestId = created._id
      } catch (err) {
        setError(err.message)
        return
      }
    }

    try {
      const { reservation } = await createReservation({
        propertyId,
        guestId,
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
            <PrimaryButton type="button" onClick={handleSubmit} loading={submitting || creatingGuest} className="!w-auto px-5">
              Create Booking
            </PrimaryButton>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Aadhaar Card Scan (Front)">
            <AadhaarScanInput label="Upload Front Side" side="front" onFileChange={setIdScanFrontFile} onExtracted={mergeExtractedFields} />
          </Field>
          <Field label="Aadhaar Card Scan (Back)">
            <AadhaarScanInput label="Upload Back Side" side="back" onFileChange={setIdScanBackFile} onExtracted={mergeExtractedFields} />
          </Field>
        </div>
        <Field label="Guest Name" required>
          <TextInput
            placeholder="Guest name"
            value={newGuest.name}
            onChange={(e) => updateGuestField({ name: e.target.value })}
          />
        </Field>
        <Field label="Phone Number" required>
          <TextInput
            placeholder="Phone number"
            value={newGuest.phone}
            onChange={(e) => updateGuestField({ phone: e.target.value })}
          />
        </Field>
        <Field label="Aadhaar Number" required>
          <TextInput
            placeholder="Aadhaar number"
            value={newGuest.aadhaarNumber}
            onChange={(e) => updateGuestField({ aadhaarNumber: e.target.value })}
          />
        </Field>
        <Field label="Address" required>
          <TextArea
            rows={2}
            placeholder="Address"
            value={newGuest.address}
            onChange={(e) => updateGuestField({ address: e.target.value })}
          />
        </Field>

        <div className="flex items-center gap-3">
          <SecondaryButton
            type="button"
            onClick={handleAddGuest}
            loading={creatingGuest}
            disabled={Boolean(createdGuestId)}
            className="!w-auto px-4"
          >
            {createdGuestId ? "Guest Added" : "+ Add Guest"}
          </SecondaryButton>
          {createdGuestId && <span className="text-xs text-success">Saved — will be used for this booking.</span>}
        </div>
        {addGuestError && <ErrorMessage message={addGuestError} />}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Check-in Date" required>
            <DatePicker value={checkInDate} onChange={(iso) => {
              setCheckInDate(iso)
              if (checkOutDate && checkOutDate <= iso) setCheckOutDate(addDays(iso, 1))
            }} />
          </Field>
          <Field label="Check-out Date" required>
            <DatePicker value={checkOutDate} onChange={setCheckOutDate} minDateIso={checkInDate ? addDays(checkInDate, 1) : undefined} />
          </Field>
        </div>

        <Field label="Rooms" required>
          <div className="flex flex-col gap-2.5">
            {roomRows.map((row, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <Dropdown value={row.roomId} onChange={(v) => handleRoomSelect(index, v)} options={roomOptions} placeholder="Select room" />
                </div>
                <div className="w-32 shrink-0">
                  <TextInput
                    type="number"
                    min="0"
                    placeholder="Rate"
                    value={row.nightlyRate}
                    onChange={(e) => updateRow(index, { nightlyRate: e.target.value })}
                  />
                </div>
                {roomRows.length > 1 && (
                  <DeleteIconButton label="Remove room" onClick={() => setPendingRemoveIndex(index)} />
                )}
              </div>
            ))}
            <DashedAddButton onClick={() => setRoomRows((rows) => [...rows, emptyRow()])}>+ Add Room</DashedAddButton>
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
            <TextInput type="number" min="0" placeholder="0" value={advancePaid} onChange={(e) => setAdvancePaid(e.target.value)} />
          </div>
        </div>

        {error && <ErrorMessage message={error} />}
      </div>

      {pendingRemoveIndex != null && (
        <ConfirmDialog
          title="Remove room?"
          message="Remove this room from the reservation?"
          confirmLabel="Remove"
          onCancel={() => setPendingRemoveIndex(null)}
          onConfirm={() => {
            setRoomRows((rows) => rows.filter((_, i) => i !== pendingRemoveIndex))
            setPendingRemoveIndex(null)
          }}
        />
      )}
    </Modal>
  )
}
