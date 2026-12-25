import { useRef, useState } from "react"
import Modal from "./Modal"
import AadhaarScanInput from "./AadhaarScanInput"
import DatePicker from "./DatePicker"
import Dropdown from "./Dropdown"
import { TextInput, TextArea, Field, Toggle, CurrencyInput } from "./FormControls"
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

// PRD.md §4.4 "Create new reservations" — guest(s), property/room selection,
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

  // A booking can carry any number of guests — "+ Add Guest" adds another
  // full set of fields (name/phone/Aadhaar/address/scans), same pattern as
  // "+ Add Room" below. Nothing is created until "Create Booking" is
  // clicked: every row is validated and its Guest record created then, the
  // first becomes the reservation's primary guestId, the rest ride along as
  // additionalGuestIds. Each row gets a stable `id` (not just its array
  // index) so removing one doesn't misattribute another row's uploaded
  // scan/OCR state after the array shifts.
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

  const updateGuestRow = (id, patch) => {
    setGuestRows((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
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
              address: fields.address || row.address,
            }
          : row
      )
    )
  }

  function validateGuestRow(row) {
    if (!row.name || row.name.trim().length < 2) return "Enter every guest's name."
    if (!/^\d{10}$/.test(row.phone.trim())) return "Enter a valid 10-digit phone number for every guest."
    if (!/^\d{4}\s?\d{4}\s?\d{4}$/.test(row.aadhaarNumber.trim())) return "Enter a valid 12-digit Aadhaar number for every guest."
    if (!row.address || row.address.trim().length < 5) return "Enter every guest's address."
    return null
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
    for (const row of guestRows) {
      const guestValidationError = validateGuestRow(row)
      if (guestValidationError) return setError(guestValidationError)
    }
    if (!checkInDate || !checkOutDate) return setError("Select check-in and check-out dates.")
    if (nights < 1) return setError("Check-out date must be after check-in date.")
    if (roomRows.some((row) => !row.roomId)) return setError("Select a room for every row.")
    if (roomRows.some((row) => row.nightlyRate === "" || Number(row.nightlyRate) < 0)) {
      return setError("Enter a valid nightly rate for every room.")
    }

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
            {guestRows.map((row, index) => (
              <div key={row.id} className="flex flex-col gap-3 rounded-md border border-border p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">Guest {index + 1}</p>
                  {guestRows.length > 1 && (
                    <DeleteIconButton label="Remove guest" onClick={() => setPendingRemoveGuestId(row.id)} />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Aadhaar Card Scan (Front)">
                    <AadhaarScanInput
                      label="Upload Front Side"
                      side="front"
                      onFileChange={(file) => updateGuestRow(row.id, { idScanFrontFile: file })}
                      onExtracted={(fields) => mergeExtractedFieldsForRow(row.id, fields)}
                    />
                  </Field>
                  <Field label="Aadhaar Card Scan (Back)">
                    <AadhaarScanInput
                      label="Upload Back Side"
                      side="back"
                      onFileChange={(file) => updateGuestRow(row.id, { idScanBackFile: file })}
                      onExtracted={(fields) => mergeExtractedFieldsForRow(row.id, fields)}
                    />
                  </Field>
                </div>
                <Field label="Guest Name" required>
                  <TextInput
                    placeholder="Guest name"
                    value={row.name}
                    onChange={(e) => updateGuestRow(row.id, { name: e.target.value })}
                  />
                </Field>
                <Field label="Phone Number" required>
                  <TextInput
                    placeholder="Phone number"
                    value={row.phone}
                    onChange={(e) => updateGuestRow(row.id, { phone: e.target.value })}
                  />
                </Field>
                <Field label="Aadhaar Number" required>
                  <TextInput
                    placeholder="Aadhaar number"
                    value={row.aadhaarNumber}
                    onChange={(e) => updateGuestRow(row.id, { aadhaarNumber: e.target.value })}
                  />
                </Field>
                <Field label="Address" required>
                  <TextArea
                    rows={2}
                    placeholder="Address"
                    value={row.address}
                    onChange={(e) => updateGuestRow(row.id, { address: e.target.value })}
                  />
                </Field>
              </div>
            ))}
            <DashedAddButton onClick={() => setGuestRows((rows) => [...rows, makeEmptyGuestRow()])}>
              + Add Guest
            </DashedAddButton>
          </div>
        </Field>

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
                  <CurrencyInput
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
            <CurrencyInput min="0" placeholder="0" value={advancePaid} onChange={(e) => setAdvancePaid(e.target.value)} />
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

      {pendingRemoveGuestId != null && (
        <ConfirmDialog
          title="Remove guest?"
          message="Remove this guest from the booking?"
          confirmLabel="Remove"
          onCancel={() => setPendingRemoveGuestId(null)}
          onConfirm={() => {
            setGuestRows((rows) => rows.filter((row) => row.id !== pendingRemoveGuestId))
            setPendingRemoveGuestId(null)
          }}
        />
      )}
    </Modal>
  )
}
