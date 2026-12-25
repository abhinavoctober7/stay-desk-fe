import { useState } from "react"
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

function emptyNewGuest() {
  return { name: "", phone: "", aadhaarNumber: "", address: "" }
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

  // A booking can carry any number of guests — "+ Add Guest" saves whatever
  // is currently filled in and resets the form for the next one, building up
  // `guests`. The in-progress form itself doesn't have to be explicitly
  // added: if it's still filled in (or no guest was added at all) when
  // "Create Booking" is clicked, it's validated and created as part of
  // submit, same as the single-guest flow before this. The first guest
  // becomes the reservation's primary guestId, everyone else rides along as
  // additionalGuestIds. Aadhaar scans come as a front (photo/name/DOB) and
  // back (address/QR) pair, so both are accepted and OCR'd independently;
  // whichever side actually contains a given field fills it in.
  const [guests, setGuests] = useState([])
  const [newGuest, setNewGuest] = useState(emptyNewGuest())
  const [idScanFrontFile, setIdScanFrontFile] = useState(null)
  const [idScanBackFile, setIdScanBackFile] = useState(null)
  // Bumped on every successful "+ Add Guest" so the two AadhaarScanInput
  // instances remount fresh — they track their own preview/autofetched
  // state internally, which resetting the file state here can't clear.
  const [guestFormKey, setGuestFormKey] = useState(0)
  const [createGuest, { isLoading: creatingGuest }] = useCreateGuestMutation()
  const [addGuestError, setAddGuestError] = useState("")
  const [pendingRemoveGuestIndex, setPendingRemoveGuestIndex] = useState(null)

  const updateGuestField = (patch) => setNewGuest((g) => ({ ...g, ...patch }))

  const mergeExtractedFields = (fields) =>
    setNewGuest((g) => ({
      ...g,
      name: fields.name || g.name,
      phone: fields.phone || g.phone,
      aadhaarNumber: fields.aadhaarNumber || g.aadhaarNumber,
      address: fields.address || g.address,
    }))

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

  const resetGuestForm = () => {
    setNewGuest(emptyNewGuest())
    setIdScanFrontFile(null)
    setIdScanBackFile(null)
    setGuestFormKey((k) => k + 1)
  }

  const handleAddGuest = async () => {
    setAddGuestError("")
    const validationError = validateGuestFields()
    if (validationError) return setAddGuestError(validationError)

    try {
      const { guest: created } = await createGuest(buildGuestBody()).unwrap()
      setGuests((list) => [...list, created])
      resetGuestForm()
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

  // A guest is still "pending" in the form if any field has something typed
  // — used to decide whether the in-progress form needs validating/creating
  // as part of submit (on top of whatever's already in `guests`).
  const hasPendingGuestInput = Object.values(newGuest).some((value) => value.trim().length > 0)

  const handleSubmit = async () => {
    setError("")

    const needsInlineGuest = guests.length === 0 || hasPendingGuestInput
    if (needsInlineGuest) {
      const guestValidationError = validateGuestFields()
      if (guestValidationError) return setError(guestValidationError)
    }
    if (!checkInDate || !checkOutDate) return setError("Select check-in and check-out dates.")
    if (nights < 1) return setError("Check-out date must be after check-in date.")
    if (roomRows.some((row) => !row.roomId)) return setError("Select a room for every row.")
    if (roomRows.some((row) => row.nightlyRate === "" || Number(row.nightlyRate) < 0)) {
      return setError("Enter a valid nightly rate for every room.")
    }

    let guestIds = guests.map((g) => g._id)
    if (needsInlineGuest) {
      try {
        const { guest: created } = await createGuest(buildGuestBody()).unwrap()
        guestIds = [...guestIds, created._id]
      } catch (err) {
        setError(err.message)
        return
      }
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
            <PrimaryButton type="button" onClick={handleSubmit} loading={submitting || creatingGuest} className="!w-auto px-5">
              Create Booking
            </PrimaryButton>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {guests.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Guests ({guests.length})
            </p>
            {guests.map((guest, index) => (
              <div
                key={guest._id}
                className="flex items-center justify-between rounded-md border border-border bg-nav-surface px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{guest.name}</p>
                  <p className="truncate text-xs text-muted">{guest.phone}</p>
                </div>
                <DeleteIconButton label="Remove guest" onClick={() => setPendingRemoveGuestIndex(index)} />
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Aadhaar Card Scan (Front)">
            <AadhaarScanInput
              key={`front-${guestFormKey}`}
              label="Upload Front Side"
              side="front"
              onFileChange={setIdScanFrontFile}
              onExtracted={mergeExtractedFields}
            />
          </Field>
          <Field label="Aadhaar Card Scan (Back)">
            <AadhaarScanInput
              key={`back-${guestFormKey}`}
              label="Upload Back Side"
              side="back"
              onFileChange={setIdScanBackFile}
              onExtracted={mergeExtractedFields}
            />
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
          <SecondaryButton type="button" onClick={handleAddGuest} loading={creatingGuest} className="!w-auto px-4">
            + Add Guest
          </SecondaryButton>
          <span className="text-xs text-muted">Add as many guests as this booking needs.</span>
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

      {pendingRemoveGuestIndex != null && (
        <ConfirmDialog
          title="Remove guest?"
          message={`Remove "${guests[pendingRemoveGuestIndex]?.name}" from this booking?`}
          confirmLabel="Remove"
          onCancel={() => setPendingRemoveGuestIndex(null)}
          onConfirm={() => {
            setGuests((list) => list.filter((_, i) => i !== pendingRemoveGuestIndex))
            setPendingRemoveGuestIndex(null)
          }}
        />
      )}
    </Modal>
  )
}
