import { useEffect, useRef, useState } from "react"
import Modal from "./Modal"
import WizardSteps from "./WizardSteps"
import DatePicker from "./DatePicker"
import Dropdown from "./Dropdown"
import CounterInput from "./CounterInput"
import { Field, Toggle, CurrencyInput, TextInput } from "./FormControls"
import GuestDetailFields, {
  ERROR_CLASS,
  makeEmptyGuest,
  hasAnyGuestData,
  validateGuestFields,
  mergeExtractedGuestFields,
} from "./GuestDetailFields"
import DeleteIconButton from "./DeleteIconButton"
import DashedAddButton from "./DashedAddButton"
import ErrorMessage from "./ErrorMessage"
import ConfirmDialog from "./ConfirmDialog"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import { useCreateReservationMutation, useCreateGuestMutation } from "../store/apiSlice"
import { addDays, nightsBetween, toISODate } from "../lib/date"
import { computePricingPreview } from "../lib/gst"
import { BOOKING_SOURCE_OPTIONS } from "../lib/reservationOptions"

// No back-dated bookings — computed once per modal instance rather than on
// every render, so it doesn't drift mid-edit if the modal's left open
// across midnight.
const TODAY_ISO = toISODate(new Date())

const STEP_LABELS = ["Main Guest", "Rooms & Occupancy", "Other Guests", "Dates & Payment"]

function emptyFieldErrors() {
  return { mainGuest: {}, source: null, guests: {}, rooms: {}, checkInDate: null, checkOutDate: null }
}

// PRD.md §4.4 "Create new reservations" — guest(s), property/room selection,
// multi-room support, nightly pricing, advance payment. Availability
// conflicts are rejected server-side (the authoritative check); this modal
// doesn't pre-filter rooms by date, it surfaces the server's rejection.
//
// Broken into 4 steps (main guest + source, rooms + occupancy, other
// guests, dates/tax/payment) rather than one long scroll — occupancy
// (adults/children) entered in Step 2 drives exactly how many additional
// guest-detail blocks Step 3 asks for.
export default function CreateReservationModal({ propertyId, rooms, onCreated, onClose }) {
  const [currentStep, setCurrentStep] = useState(1)

  const [mainGuest, setMainGuest] = useState(() => makeEmptyGuest())
  const [source, setSource] = useState("")

  const [adultsCount, setAdultsCount] = useState(1)
  const [childrenCount, setChildrenCount] = useState(0)

  const nextRoomRowId = useRef(1)
  const makeEmptyRoomRow = () => ({ id: nextRoomRowId.current++, roomId: "", nightlyRate: "" })
  const [roomRows, setRoomRows] = useState(() => [makeEmptyRoomRow()])
  const [pendingRemoveRoomId, setPendingRemoveRoomId] = useState(null)

  // Guests 2+ — count kept in sync with `adultsCount` (Step 2). Each row
  // gets a stable `id` (not just its array index) so removing one doesn't
  // misattribute another row's uploaded scan/OCR state — or its field
  // errors — after the array shifts.
  const nextGuestRowId = useRef(1)
  const [additionalGuestRows, setAdditionalGuestRows] = useState([])
  const [pendingRemoveGuestId, setPendingRemoveGuestId] = useState(null)
  // Holds the requested adults count while the user confirms losing data
  // already entered for guest(s) that count would remove.
  const [pendingAdultsCount, setPendingAdultsCount] = useState(null)

  const [checkInDate, setCheckInDate] = useState("")
  const [checkOutDate, setCheckOutDate] = useState("")
  const [advancePaid, setAdvancePaid] = useState("")
  const [taxInclusive, setTaxInclusive] = useState(false)

  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState(emptyFieldErrors)
  const [createReservation, { isLoading: submitting }] = useCreateReservationMutation()
  const [createGuest] = useCreateGuestMutation()

  const updateMainGuest = (patch) => {
    setMainGuest((g) => ({ ...g, ...patch }))
    setFieldErrors((prev) => {
      const rowErrors = { ...prev.mainGuest }
      let changed = false
      for (const name of Object.keys(patch)) {
        if (rowErrors[name]) {
          delete rowErrors[name]
          changed = true
        }
      }
      return changed ? { ...prev, mainGuest: rowErrors } : prev
    })
  }

  const updateAdditionalGuestRow = (id, patch) => {
    setAdditionalGuestRows((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
    setFieldErrors((prev) => {
      if (!prev.guests[id]) return prev
      const rowErrors = { ...prev.guests[id] }
      let changed = false
      for (const name of Object.keys(patch)) {
        if (rowErrors[name]) {
          delete rowErrors[name]
          changed = true
        }
      }
      if (!changed) return prev
      return { ...prev, guests: { ...prev.guests, [id]: rowErrors } }
    })
  }

  const clearAdditionalGuestErrors = (id, fields) => {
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

  const clearMainGuestErrors = (fields) => {
    setFieldErrors((prev) => {
      const rowErrors = { ...prev.mainGuest }
      let changed = false
      for (const name of fields) {
        if (rowErrors[name]) {
          delete rowErrors[name]
          changed = true
        }
      }
      return changed ? { ...prev, mainGuest: rowErrors } : prev
    })
  }

  const mergeExtractedFieldsForMain = (fields) => {
    setMainGuest((g) => mergeExtractedGuestFields(g, fields))
    clearMainGuestErrors(["name", "phone", "aadhaarNumber", "address"])
  }

  const mergeExtractedFieldsForAdditionalRow = (id, fields) => {
    setAdditionalGuestRows((rows) =>
      rows.map((row) => (row.id === id ? mergeExtractedGuestFields(row, fields) : row))
    )
    clearAdditionalGuestErrors(id, ["name", "phone", "aadhaarNumber", "address"])
  }

  function buildGuestBody(guest) {
    const fields = { name: guest.name, phone: guest.phone, aadhaarNumber: guest.aadhaarNumber, address: guest.address }
    if (!guest.idScanFrontFile && !guest.idScanBackFile) return fields
    // A scan file means the request has to go as multipart form data (not
    // JSON) — fetchBaseQuery detects a FormData body and lets the browser
    // set the multipart content-type/boundary itself.
    const body = new FormData()
    Object.entries(fields).forEach(([key, value]) => body.append(key, value))
    if (guest.idScanFrontFile) body.append("idScanFront", guest.idScanFrontFile)
    if (guest.idScanBackFile) body.append("idScanBack", guest.idScanBackFile)
    return body
  }

  const roomOptions = rooms.map((room) => ({
    value: room._id,
    label: `${room.roomNumber} · ${room.roomTypeId?.name ?? "Unknown type"}`,
  }))

  // Adults/Children can't exceed what the selected room(s)' room types
  // actually hold — summed across every selected room, since a booking can
  // carry more than one. Returns `null` for either cap if no room is
  // selected yet, or if a selected room's type is missing that occupancy
  // value (legacy data) — safer to not enforce a cap we can't compute than
  // to block the user on incomplete data.
  function computeOccupancyCaps() {
    const selectedRooms = roomRows.map((row) => rooms.find((r) => r._id === row.roomId)).filter(Boolean)
    if (selectedRooms.length === 0) return { maxAdults: null, maxChildren: null }

    let maxAdults = 0
    let maxChildren = 0
    for (const room of selectedRooms) {
      const type = room.roomTypeId
      if (!type || type.maxOccupancy == null) return { maxAdults: null, maxChildren: null }
      maxAdults += type.maxOccupancy
      maxChildren += type.maxChildOccupancy ?? 0
    }
    return { maxAdults, maxChildren }
  }

  const { maxAdults, maxChildren } = computeOccupancyCaps()

  // Keeps `additionalGuestRows` in sync with a new adults count — trims
  // from (or appends to) the end. Called only once the caller has decided
  // it's safe (no confirmation needed, or the user already confirmed).
  function applyAdultsCount(newCount) {
    setAdultsCount(newCount)
    setAdditionalGuestRows((rows) => {
      const targetExtra = Math.max(newCount - 1, 0)
      if (targetExtra === rows.length) return rows
      if (targetExtra > rows.length) {
        return [
          ...rows,
          ...Array.from({ length: targetExtra - rows.length }, () => ({ id: nextGuestRowId.current++, ...makeEmptyGuest() })),
        ]
      }
      return rows.slice(0, targetExtra)
    })
  }

  function commitAdultsCount(rawValue) {
    let newCount = Math.max(Math.trunc(Number(rawValue)) || 1, 1)
    if (maxAdults != null) newCount = Math.min(newCount, maxAdults)
    const targetExtra = Math.max(newCount - 1, 0)
    if (targetExtra >= additionalGuestRows.length) {
      applyAdultsCount(newCount)
      return
    }
    const removedRows = additionalGuestRows.slice(targetExtra)
    if (removedRows.some(hasAnyGuestData)) {
      setPendingAdultsCount(newCount)
    } else {
      applyAdultsCount(newCount)
    }
  }

  // Commits on blur/Enter rather than every keystroke — otherwise typing
  // "12" would momentarily apply as "1" and could trigger the data-loss
  // confirm dialog before the second digit lands. The draft re-syncs to
  // `adultsCount` whenever it changes from elsewhere (a per-row delete, or
  // confirming the dialog above).
  const [adultsDraft, setAdultsDraft] = useState(String(adultsCount))
  useEffect(() => {
    setAdultsDraft(String(adultsCount))
  }, [adultsCount])

  // Clamps Adults/Children down whenever the selected rooms' combined
  // capacity shrinks below the current count (e.g. a room gets swapped for
  // a smaller type, or removed). Adults goes through `commitAdultsCount` so
  // trimming additional-guest rows still gets the same data-loss confirm
  // as a manual edit would.
  useEffect(() => {
    if (maxAdults != null && adultsCount > maxAdults) commitAdultsCount(maxAdults)
    if (maxChildren != null && childrenCount > maxChildren) setChildrenCount(maxChildren)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxAdults, maxChildren])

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

  function computeRoomErrors() {
    const roomErrors = {}
    for (const row of roomRows) {
      const rowErrors = {}
      if (!row.roomId) rowErrors.roomId = "Select a room."
      const rate = Number(row.nightlyRate)
      if (row.nightlyRate === "" || !Number.isFinite(rate) || rate < 0) rowErrors.nightlyRate = "Enter a valid rate."
      if (Object.keys(rowErrors).length > 0) roomErrors[row.id] = rowErrors
    }
    return roomErrors
  }

  function computeDateErrors() {
    let checkInDateError = null
    let checkOutDateError = null
    if (!checkInDate) checkInDateError = "Select a check-in date."
    else if (checkInDate < TODAY_ISO) checkInDateError = "Can't be in the past."
    if (!checkOutDate) checkOutDateError = "Select a check-out date."
    if (checkInDate && checkOutDate && nights < 1) checkOutDateError = "Must be after check-in date."
    return { checkInDateError, checkOutDateError }
  }

  // Validates just the fields on one step — used by "Next" to gate forward
  // progress without forcing the user to fix every later step first.
  function validateStep(step) {
    if (step === 1) {
      const mainGuestErrors = validateGuestFields(mainGuest)
      const sourceError = source ? null : "Select how this guest found you."
      setFieldErrors((prev) => ({ ...prev, mainGuest: mainGuestErrors, source: sourceError }))
      return Object.keys(mainGuestErrors).length === 0 && !sourceError
    }
    if (step === 2) {
      const roomErrors = computeRoomErrors()
      setFieldErrors((prev) => ({ ...prev, rooms: roomErrors }))
      return Object.keys(roomErrors).length === 0
    }
    if (step === 3) {
      const guestErrors = {}
      for (const row of additionalGuestRows) {
        const rowErrors = validateGuestFields(row)
        if (Object.keys(rowErrors).length > 0) guestErrors[row.id] = rowErrors
      }
      setFieldErrors((prev) => ({ ...prev, guests: guestErrors }))
      return Object.keys(guestErrors).length === 0
    }
    if (step === 4) {
      const { checkInDateError, checkOutDateError } = computeDateErrors()
      setFieldErrors((prev) => ({ ...prev, checkInDate: checkInDateError, checkOutDate: checkOutDateError }))
      return !checkInDateError && !checkOutDateError
    }
    return true
  }

  const handleNext = () => {
    if (!validateStep(currentStep)) return
    setCurrentStep((s) => Math.min(s + 1, 4))
  }
  const handleBack = () => setCurrentStep((s) => Math.max(s - 1, 1))

  const handleSubmit = async () => {
    setError("")

    const mainGuestErrors = validateGuestFields(mainGuest)
    const sourceError = source ? null : "Select how this guest found you."
    const roomErrors = computeRoomErrors()
    const guestErrors = {}
    for (const row of additionalGuestRows) {
      const rowErrors = validateGuestFields(row)
      if (Object.keys(rowErrors).length > 0) guestErrors[row.id] = rowErrors
    }
    const { checkInDateError, checkOutDateError } = computeDateErrors()

    setFieldErrors({
      mainGuest: mainGuestErrors,
      source: sourceError,
      rooms: roomErrors,
      guests: guestErrors,
      checkInDate: checkInDateError,
      checkOutDate: checkOutDateError,
    })

    if (Object.keys(mainGuestErrors).length > 0 || sourceError) return setCurrentStep(1)
    if (Object.keys(roomErrors).length > 0) return setCurrentStep(2)
    if (Object.keys(guestErrors).length > 0) return setCurrentStep(3)
    if (checkInDateError || checkOutDateError) return setCurrentStep(4)

    const guestIds = []
    try {
      for (const guest of [mainGuest, ...additionalGuestRows]) {
        const { guest: created } = await createGuest(buildGuestBody(guest)).unwrap()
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
        source,
        childrenCount,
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
      scrollResetKey={currentStep}
      subHeader={<WizardSteps steps={STEP_LABELS} current={currentStep} onStepClick={(step) => setCurrentStep(step)} />}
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
            {currentStep > 1 && (
              <SecondaryButton type="button" onClick={handleBack} className="!w-auto px-5">
                Back
              </SecondaryButton>
            )}
            {currentStep < 4 ? (
              <PrimaryButton type="button" onClick={handleNext} className="!w-auto px-5">
                Next
              </PrimaryButton>
            ) : (
              <PrimaryButton type="button" onClick={handleSubmit} loading={submitting} className="!w-auto px-5">
                Create Booking
              </PrimaryButton>
            )}
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Ties to the same 85vh the dialog itself is capped at (minus header/
            footer/padding) rather than a flat pixel value — a flat value tall
            enough to look right on a big screen forces a pointless scrollbar
            on a short step on a shorter screen, since nothing scrolls into
            view past it (the footer is pinned, not inside this area). */}
        <div className="flex min-h-[calc(85vh-216px)] flex-col gap-4">
        {currentStep === 1 && (
          <>
            <GuestDetailFields
              value={mainGuest}
              errors={fieldErrors.mainGuest}
              onChange={updateMainGuest}
              onExtracted={mergeExtractedFieldsForMain}
            />
            <Field label="Source of Booking" required error={fieldErrors.source}>
              <Dropdown
                value={source}
                onChange={(v) => {
                  setSource(v)
                  setFieldErrors((prev) => (prev.source ? { ...prev, source: null } : prev))
                }}
                options={BOOKING_SOURCE_OPTIONS}
                placeholder="Select source"
                error={Boolean(fieldErrors.source)}
              />
            </Field>
          </>
        )}

        {currentStep === 2 && (
          <>
            <Field label="Rooms" required>
              <div className="flex flex-col gap-2.5">
                {roomRows.map((row) => {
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
                <DashedAddButton onClick={() => setRoomRows((rows) => [...rows, makeEmptyRoomRow()])}>
                  + Add Room
                </DashedAddButton>
              </div>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Adults"
                required
                hint={`Includes the main guest.${maxAdults != null ? ` Max ${maxAdults} for the selected room(s).` : ""}`}
              >
                <CounterInput
                  onDecrement={() => commitAdultsCount(adultsCount - 1)}
                  onIncrement={() => commitAdultsCount(adultsCount + 1)}
                  decrementDisabled={adultsCount <= 1}
                  incrementDisabled={maxAdults != null && adultsCount >= maxAdults}
                >
                  <TextInput
                    type="number"
                    min="1"
                    max={maxAdults ?? undefined}
                    value={adultsDraft}
                    onChange={(e) => setAdultsDraft(e.target.value)}
                    onBlur={(e) => commitAdultsCount(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur()
                    }}
                  />
                </CounterInput>
              </Field>
              <Field label="Children" hint={maxChildren != null ? `Max ${maxChildren} for the selected room(s).` : undefined}>
                <CounterInput
                  onDecrement={() => setChildrenCount((n) => Math.max(n - 1, 0))}
                  onIncrement={() => setChildrenCount((n) => (maxChildren != null ? Math.min(n + 1, maxChildren) : n + 1))}
                  decrementDisabled={childrenCount <= 0}
                  incrementDisabled={maxChildren != null && childrenCount >= maxChildren}
                >
                  <TextInput
                    type="number"
                    min="0"
                    max={maxChildren ?? undefined}
                    value={childrenCount}
                    onChange={(e) => {
                      let next = Math.max(Math.trunc(Number(e.target.value)) || 0, 0)
                      if (maxChildren != null) next = Math.min(next, maxChildren)
                      setChildrenCount(next)
                    }}
                  />
                </CounterInput>
              </Field>
            </div>
          </>
        )}

        {currentStep === 3 && (
          <Field label="Other Guests">
            {additionalGuestRows.length === 0 ? (
              <p className="rounded-md border border-dashed border-border-strong px-3.5 py-4 text-center text-sm text-muted">
                No other guests on this booking — set Adults to more than 1 in Step 2 to add some.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {additionalGuestRows.map((row, index) => (
                  <GuestDetailFields
                    key={row.id}
                    title={`Guest ${index + 2}`}
                    value={row}
                    errors={fieldErrors.guests[row.id] ?? {}}
                    onChange={(patch) => updateAdditionalGuestRow(row.id, patch)}
                    onExtracted={(fields) => mergeExtractedFieldsForAdditionalRow(row.id, fields)}
                    onRemove={() => setPendingRemoveGuestId(row.id)}
                  />
                ))}
              </div>
            )}
          </Field>
        )}

        {currentStep === 4 && (
          <>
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

            <Toggle label="Tax Inclusive" checked={taxInclusive} onChange={(e) => setTaxInclusive(e.target.checked)} />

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
          </>
        )}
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
            setAdditionalGuestRows((rows) => rows.filter((row) => row.id !== pendingRemoveGuestId))
            setAdultsCount((n) => Math.max(n - 1, 1))
            setFieldErrors((prev) => {
              if (!prev.guests[pendingRemoveGuestId]) return prev
              const { [pendingRemoveGuestId]: _removed, ...rest } = prev.guests
              return { ...prev, guests: rest }
            })
            setPendingRemoveGuestId(null)
          }}
        />
      )}

      {pendingAdultsCount != null && (
        <ConfirmDialog
          title="Reduce guest count?"
          message="This removes the details already entered for the extra guest(s). Continue?"
          confirmLabel="Remove"
          onCancel={() => setPendingAdultsCount(null)}
          onConfirm={() => {
            applyAdultsCount(pendingAdultsCount)
            setPendingAdultsCount(null)
          }}
        />
      )}
    </Modal>
  )
}
