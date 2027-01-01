import { useEffect, useMemo, useRef, useState } from "react"
import { useDispatch } from "react-redux"
import Drawer from "./Drawer"
import WizardSteps from "./WizardSteps"
import DatePicker from "./DatePicker"
import Dropdown from "./Dropdown"
import RoomMultiSelect from "./RoomMultiSelect"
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
import InfoGrid, { InfoItem } from "./InfoGrid"
import ConfirmDialog from "./ConfirmDialog"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import {
  apiSlice,
  useCreateBookingMutation,
  useUpdateBookingMutation,
  useCreateGuestMutation,
  useUpdateGuestMutation,
  useListRoomsForDatesQuery,
  useLazyFindGuestByAadhaarQuery,
} from "../store/apiSlice"
import { addDays, nightsBetween, toISODate, formatDisplayDate } from "../lib/date"
import { computePricingPreview, gstRateForNightlyRate } from "../lib/gst"
import { PAYMENT_METHOD_OPTIONS, PAYMENT_METHOD_LABELS } from "../lib/paymentMethods"
import { BOOKING_SOURCE_OPTIONS, BOOKING_SOURCE_LABELS } from "../lib/bookingOptions"

// No back-dated bookings — computed once per modal instance rather than on
// every render, so it doesn't drift mid-edit if the modal's left open
// across midnight.
const TODAY_ISO = toISODate(new Date())

const STEP_LABELS = ["Dates, Rooms & Occupancy", "Guests", "Payment"]

// Edit Booking pre-fill — every room carries the same additional-guest list
// (no per-room assignment UI), so dedupe across rooms and exclude the
// primary guest. Mirrors BookingDetail's identical derivation.
function deriveAdditionalGuestsFromBooking(booking) {
  if (!booking) return []
  const seen = new Set([String(booking.guestId?._id)])
  const guests = []
  for (const room of booking.rooms) {
    for (const guest of room.guestIds ?? []) {
      if (!seen.has(String(guest._id))) {
        seen.add(String(guest._id))
        guests.push(guest)
      }
    }
  }
  return guests
}

// Edit Booking pre-fill — a row sourced from an already-persisted Guest
// doc: `_existingGuestId` routes handleSubmit to update it in place instead
// of creating a new one, `_hasExistingScan` skips re-requiring an Aadhaar
// upload (see GuestDetailFields.validateGuestFields).
function guestToRow(guest) {
  // Guest.documents[] (not a flat field) is where an Aadhaar number actually
  // lives on a persisted guest — GuestDetailFields' own shape just flattens
  // it for the form, same convention buildGuestBody()/createGuest() already
  // use going the other direction.
  const aadhaarDoc = guest.documents?.find((d) => d.type === "aadhaar")
  return {
    name: guest.name ?? "",
    phone: guest.phone ?? "",
    aadhaarNumber: aadhaarDoc?.number ?? "",
    address: guest.address ?? "",
    idScanFrontFile: null,
    idScanBackFile: null,
    _existingGuestId: guest._id,
    _hasExistingScan: Boolean(aadhaarDoc),
  }
}

function emptyFieldErrors() {
  return {
    mainGuest: {},
    source: null,
    guests: {},
    children: {},
    rooms: {},
    roomsGeneral: null,
    checkInDate: null,
    checkOutDate: null,
  }
}

// PRD.md §4.4 "Create new bookings" — guest(s), property/room selection,
// multi-room support, nightly pricing, advance payment. Availability
// conflicts are rejected server-side (the authoritative check); this modal
// doesn't pre-filter rooms by date, it surfaces the server's rejection.
//
// Broken into 3 steps (dates/rooms/occupancy, all guests, payment) rather
// than one long scroll — occupancy (adults/children) entered in Step 1
// drives exactly how many additional guest-detail blocks the Guests step
// asks for.
// `booking` (optional) — Edit Booking: same wizard, pre-filled from an
// existing confirmed booking, submitting via updateBooking instead
// of createBooking. Every other prop/behavior is shared with Create.
// `embedded` — BookingDetail.jsx's own read-only info section reuses this
// component's entire viewOnly render (same Source/Dates/Rooms/Occupancy,
// Guests, Payment sections, same component instances) rather than
// duplicating that markup, just inline on the page instead of inside a
// Drawer — BookingDetail supplies its own heading/back-link and its own
// action buttons/ledger below. Always paired with `viewOnly`; there's no
// embedded Create/Edit.
export default function CreateBookingModal({
  propertyId,
  rooms,
  booking,
  viewOnly = false,
  embedded = false,
  onCreated,
  onClose,
}) {
  const isEditing = Boolean(booking) && !viewOnly
  const dispatch = useDispatch()

  // One key per mount of this modal (one booking attempt) — stays the same
  // across retries of that same attempt (a double-click firing handleSubmit
  // twice before the first response lands, or fixing a validation error and
  // resubmitting), so the server can recognize a replay instead of creating
  // a duplicate booking. Never regenerated mid-session: this component
  // unmounts on success/close, so the next booking attempt gets a fresh one.
  const idempotencyKeyRef = useRef(crypto.randomUUID())

  const [currentStep, setCurrentStep] = useState(1)

  const [mainGuest, setMainGuest] = useState(() =>
    booking?.guestId ? guestToRow(booking.guestId) : makeEmptyGuest()
  )
  // True once an Aadhaar scan's number matched an existing guest record —
  // shown as a banner so staff know phone/address came from that record,
  // not off the card itself. Reset at the start of each new scan attempt.
  const [mainGuestIsReturning, setMainGuestIsReturning] = useState(false)
  const [source, setSource] = useState(() => booking?.source ?? "walk_in")

  // Computed once at mount, not on every render — this only needs to seed
  // the initial additionalGuestRows/adultsCount below, same "one mount, one
  // attempt" reasoning as idempotencyKeyRef.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initialAdditionalGuests = useMemo(() => deriveAdditionalGuestsFromBooking(booking), [])

  const [adultsCount, setAdultsCount] = useState(() => (booking ? 1 + initialAdditionalGuests.length : 1))
  const [childrenCount, setChildrenCount] = useState(() => booking?.childrenCount ?? 0)

  // One optional name/age row per child (the Guests step) — nothing shows until the
  // user clicks "+ Add Child", capped at `childrenCount` (Step 1). If
  // childrenCount drops below the rows already added, trim from the end —
  // no data-loss confirm like adults get, a child's name/age is optional
  // and low-stakes, unlike a guest's full KYC.
  const nextChildRowId = useRef((booking?.children?.length ?? 0) + 1)
  const [childDetails, setChildDetails] = useState(() =>
    (booking?.children ?? []).map((c, i) => ({ id: i + 1, name: c.name ?? "", age: c.age != null ? String(c.age) : "" }))
  )
  useEffect(() => {
    setChildDetails((rows) => (rows.length > childrenCount ? rows.slice(0, childrenCount) : rows))
  }, [childrenCount])
  function handleAddChildRow() {
    if (childDetails.length >= childrenCount) return
    setChildDetails((rows) => [...rows, { id: nextChildRowId.current++, name: "", age: "" }])
  }
  function handleRemoveChildRow(id) {
    setChildDetails((rows) => rows.filter((row) => row.id !== id))
    setFieldErrors((prev) => {
      if (!prev.children[id]) return prev
      const { [id]: _removed, ...rest } = prev.children
      return { ...prev, children: rest }
    })
  }
  function updateChildRow(id, patch) {
    setChildDetails((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
    setFieldErrors((prev) => {
      if (!prev.children[id]) return prev
      const rowErrors = { ...prev.children[id] }
      let changed = false
      for (const name of Object.keys(patch)) {
        if (rowErrors[name]) {
          delete rowErrors[name]
          changed = true
        }
      }
      if (!changed) return prev
      return { ...prev, children: { ...prev.children, [id]: rowErrors } }
    })
  }

  // One row per selected room — populated by clicking tiles in
  // RoomMultiSelect (a genuine multi-select, not a dropdown-per-row), not
  // by an "+ Add Room" button. Starts empty; clicking an available tile
  // toggles it on (push a row) or off (remove it).
  const nextRoomRowId = useRef((booking?.rooms?.length ?? 0) + 1)
  const [roomRows, setRoomRows] = useState(() =>
    (booking?.rooms ?? []).map((r, i) => ({
      id: i + 1,
      roomId: r.roomId?._id ?? r.roomId,
      nightlyRate: String(r.nightlyRate),
    }))
  )
  const checkInFieldRef = useRef(null)

  // Guests 2+ — count kept in sync with `adultsCount` (Step 1). Each row
  // gets a stable `id` (not just its array index) so removing one doesn't
  // misattribute another row's uploaded scan/OCR state — or its field
  // errors — after the array shifts.
  const nextGuestRowId = useRef(initialAdditionalGuests.length + 1)
  const [additionalGuestRows, setAdditionalGuestRows] = useState(() =>
    initialAdditionalGuests.map((g, i) => ({ id: i + 1, ...guestToRow(g) }))
  )
  // Row ids whose Aadhaar scan matched an existing guest record — same
  // "returning guest" banner as mainGuestIsReturning, per row.
  const [returningGuestRowIds, setReturningGuestRowIds] = useState(() => new Set())
  const [pendingRemoveGuestId, setPendingRemoveGuestId] = useState(null)
  // Holds the requested adults count while the user confirms losing data
  // already entered for guest(s) that count would remove.
  const [pendingAdultsCount, setPendingAdultsCount] = useState(null)

  const [checkInDate, setCheckInDate] = useState(() => booking?.checkInDate?.slice(0, 10) ?? "")
  const [checkOutDate, setCheckOutDate] = useState(() => booking?.checkOutDate?.slice(0, 10) ?? "")
  const [advancePaid, setAdvancePaid] = useState(() => (booking ? String(booking.advancePaid) : ""))
  const [advancePaymentMethod, setAdvancePaymentMethod] = useState(() => booking?.advancePaymentMethod ?? "cash")
  const [taxInclusive, setTaxInclusive] = useState(() => booking?.taxInclusive ?? false)

  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState(emptyFieldErrors)
  const [createBooking, { isLoading: creating }] = useCreateBookingMutation()
  const [updateBooking, { isLoading: updating }] = useUpdateBookingMutation()
  const submitting = creating || updating
  const [createGuest] = useCreateGuestMutation()
  const [updateGuest] = useUpdateGuestMutation()
  const [triggerFindGuestByAadhaar] = useLazyFindGuestByAadhaarQuery()

  // Debounces the dates that actually drive the availability query — picking
  // check-in then immediately adjusting check-out (or re-picking either one)
  // shouldn't fire a request per click. Adults/Children ride along too: a
  // guest-count change doesn't need a fresh request (capacity is already
  // known client-side from each room's type), but should still prompt the
  // same "re-check" pass so the debounce window covers both triggers.
  const [debouncedDates, setDebouncedDates] = useState({ checkInDate: "", checkOutDate: "" })
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedDates({ checkInDate, checkOutDate }), 400)
    return () => clearTimeout(timer)
  }, [checkInDate, checkOutDate, adultsCount, childrenCount])

  // Once both dates are picked (Step 1), re-fetch rooms with
  // `availableForDates` computed server-side for that exact range —
  // housekeepingStatus alone doesn't know about a future booking that
  // overlaps these dates. Falls back to the plain `rooms` prop until then.
  const { data: roomsForDatesData, isFetching: loadingRoomsForDates } = useListRoomsForDatesQuery(
    {
      propertyId,
      checkInDate: debouncedDates.checkInDate,
      checkOutDate: debouncedDates.checkOutDate,
      // Otherwise this booking's own current room(s) would show up "Booked"
      // against itself for these exact dates.
      excludeBookingId: booking?._id,
    },
    { skip: !debouncedDates.checkInDate || !debouncedDates.checkOutDate }
  )
  const roomsForDates = checkInDate && checkOutDate ? (roomsForDatesData?.rooms ?? rooms) : rooms

  // Rooms the picker would actually let someone select right now — same
  // "available" criteria RoomPickerPopover itself uses (housekeeping status
  // + no date conflict), so the pill below the date fields never disagrees
  // with what the picker shows.
  const availableRoomCount = roomsForDates.filter(
    (room) => room.housekeepingStatus === "available" && room.availableForDates !== false
  ).length
  // True while the debounce timer is still pending (dates just changed) or
  // the request itself is in flight — covers the gap where `roomsForDates`
  // would otherwise still be the stale pre-debounce data.
  const checkingAvailability =
    checkInDate !== debouncedDates.checkInDate || checkOutDate !== debouncedDates.checkOutDate || loadingRoomsForDates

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

  // An Aadhaar card itself never prints a phone number — but if this exact
  // Aadhaar number already belongs to a returning guest, their existing
  // record has one on file. Only fills fields still blank, same as the OCR
  // merge itself; silently does nothing if no match or the lookup fails,
  // since this is a best-effort convenience, not something to block on.
  async function autofillFromExistingGuest(aadhaarNumber, applyUpdater, clearErrorsFn, markReturning) {
    if (!/^\d{12}$/.test(aadhaarNumber)) return
    try {
      const { data } = await triggerFindGuestByAadhaar(aadhaarNumber)
      const existing = data?.guest
      if (!existing) return
      applyUpdater((g) => ({
        ...g,
        name: g.name || existing.name || g.name,
        phone: g.phone || existing.phone || g.phone,
        address: g.address || existing.address || g.address,
      }))
      clearErrorsFn(["name", "phone", "address"])
      markReturning()
    } catch {
      // best-effort — silently skip
    }
  }

  const mergeExtractedFieldsForMain = (fields) => {
    let merged
    setMainGuest((g) => {
      merged = mergeExtractedGuestFields(g, fields)
      return merged
    })
    clearMainGuestErrors(["name", "phone", "aadhaarNumber", "address"])
    setMainGuestIsReturning(false)
    if (merged) {
      autofillFromExistingGuest(merged.aadhaarNumber, setMainGuest, clearMainGuestErrors, () => setMainGuestIsReturning(true))
    }
  }

  const mergeExtractedFieldsForAdditionalRow = (id, fields) => {
    let merged
    setAdditionalGuestRows((rows) =>
      rows.map((row) => {
        if (row.id !== id) return row
        merged = mergeExtractedGuestFields(row, fields)
        return merged
      })
    )
    clearAdditionalGuestErrors(id, ["name", "phone", "aadhaarNumber", "address"])
    setReturningGuestRowIds((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    if (merged) {
      autofillFromExistingGuest(
        merged.aadhaarNumber,
        (updater) => setAdditionalGuestRows((rows) => rows.map((row) => (row.id === id ? updater(row) : row))),
        (fields) => clearAdditionalGuestErrors(id, fields),
        () => setReturningGuestRowIds((prev) => new Set(prev).add(id))
      )
    }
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
    // Nothing shows until "+ Add Guest" is clicked — only trim here if the
    // new (lower) cap is now below rows already added.
    setAdditionalGuestRows((rows) => {
      const targetExtra = Math.max(newCount - 1, 0)
      return rows.length > targetExtra ? rows.slice(0, targetExtra) : rows
    })
  }

  function handleAddGuestRow() {
    if (additionalGuestRows.length >= Math.max(adultsCount - 1, 0)) return
    setAdditionalGuestRows((rows) => [...rows, { id: nextGuestRowId.current++, ...makeEmptyGuest() }])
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

  // Clicking a tile in RoomMultiSelect toggles it — adds a row (prefilled
  // with its room type's base rate) if not yet selected, removes it if it
  // already is. No confirm dialog: unlike removing a guest, there's no KYC
  // data at stake, and re-selecting the same room is one click away.
  const handleToggleRoom = (roomId) => {
    setRoomRows((rows) => {
      if (rows.some((row) => row.roomId === roomId)) return rows.filter((row) => row.roomId !== roomId)
      const room = roomsForDates.find((r) => r._id === roomId)
      return [
        ...rows,
        {
          id: nextRoomRowId.current++,
          roomId,
          nightlyRate: room?.roomTypeId?.basePrice != null ? String(room.roomTypeId.basePrice) : "",
        },
      ]
    })
    setFieldErrors((prev) => (prev.roomsGeneral ? { ...prev, roomsGeneral: null } : prev))
  }

  const nights = nightsBetween(checkInDate, checkOutDate)
  const effectiveNights = Math.max(nights, 0)
  const { subtotal, taxAmount, totalAmount } = computePricingPreview(
    roomRows.map((row) => Number(row.nightlyRate) || 0),
    effectiveNights,
    taxInclusive
  )
  const balanceDue = Math.max(0, totalAmount - (advancePaid === "" ? 0 : Number(advancePaid) || 0))

  // Per-room pricing — each room's own GST slab, since a higher-tariff room
  // (>₹7,500/night) can land in a different bracket than a cheaper one in
  // the same booking (lib/gst.js's gstRateForNightlyRate is per room/night,
  // independent of every other room).
  const roomBreakdown = roomRows
    .filter((row) => row.roomId && row.nightlyRate !== "")
    .map((row) => {
      const room = rooms.find((r) => r._id === row.roomId)
      const rate = Number(row.nightlyRate) || 0
      const gstRate = gstRateForNightlyRate(rate)
      let base = rate
      let tax = rate * gstRate
      if (taxInclusive) {
        base = rate / (1 + gstRate)
        tax = rate - base
      }
      base *= effectiveNights
      tax *= effectiveNights
      return {
        id: row.id,
        label: room ? `${room.roomNumber} · ${room.roomTypeId?.name ?? "Unknown type"}` : "Room",
        gstRate,
        subtotal: Math.round(base * 100) / 100,
        taxAmount: Math.round(tax * 100) / 100,
        totalAmount: Math.round((base + tax) * 100) / 100,
      }
    })
  const uniqueGstRates = [...new Set(roomBreakdown.map((r) => r.gstRate))]
  const singleGstRate = uniqueGstRates.length === 1 ? uniqueGstRates[0] : null

  function computeRoomsGeneralError() {
    return roomRows.length === 0 ? "Select at least one room." : null
  }

  function computeRoomErrors() {
    const roomErrors = {}
    for (const row of roomRows) {
      const rowErrors = {}
      const rate = Number(row.nightlyRate)
      if (row.nightlyRate === "" || !Number.isFinite(rate) || rate < 0) rowErrors.nightlyRate = "Enter a valid rate."
      if (Object.keys(rowErrors).length > 0) roomErrors[row.id] = rowErrors
    }
    return roomErrors
  }

  // Both name and age are optional — age is only checked for a sane format
  // (whole number, 0-17) when the user actually enters one.
  function computeChildErrors() {
    const childErrors = {}
    for (const row of childDetails) {
      const rowErrors = {}
      if (row.age !== "" && row.age != null) {
        const age = Number(row.age)
        if (!Number.isInteger(age) || age < 0 || age > 17) rowErrors.age = "Enter a valid age (0-17)."
      }
      if (Object.keys(rowErrors).length > 0) childErrors[row.id] = rowErrors
    }
    return childErrors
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
      const roomErrors = computeRoomErrors()
      const roomsGeneralError = computeRoomsGeneralError()
      const { checkInDateError, checkOutDateError } = computeDateErrors()
      const sourceError = source ? null : "Select how this guest found you."
      setFieldErrors((prev) => ({
        ...prev,
        rooms: roomErrors,
        roomsGeneral: roomsGeneralError,
        checkInDate: checkInDateError,
        checkOutDate: checkOutDateError,
        source: sourceError,
      }))
      return (
        Object.keys(roomErrors).length === 0 &&
        !roomsGeneralError &&
        !checkInDateError &&
        !checkOutDateError &&
        !sourceError
      )
    }
    if (step === 2) {
      const mainGuestErrors = validateGuestFields(mainGuest)
      const guestErrors = {}
      for (const row of additionalGuestRows) {
        const rowErrors = validateGuestFields(row, { required: false })
        if (Object.keys(rowErrors).length > 0) guestErrors[row.id] = rowErrors
      }
      const childErrors = computeChildErrors()
      setFieldErrors((prev) => ({ ...prev, mainGuest: mainGuestErrors, guests: guestErrors, children: childErrors }))
      return Object.keys(mainGuestErrors).length === 0 && Object.keys(guestErrors).length === 0 && Object.keys(childErrors).length === 0
    }
    return true
  }

  const handleNext = () => {
    // Nothing to validate when just viewing — every field is pre-filled
    // from a real booking and none of it can be changed anyway.
    if (!viewOnly && !validateStep(currentStep)) return
    setCurrentStep((s) => Math.min(s + 1, 3))
  }
  const handleBack = () => setCurrentStep((s) => Math.max(s - 1, 1))

  const handleSubmit = async () => {
    setError("")

    const mainGuestErrors = validateGuestFields(mainGuest)
    const sourceError = source ? null : "Select how this guest found you."
    const roomErrors = computeRoomErrors()
    const roomsGeneralError = computeRoomsGeneralError()
    const guestErrors = {}
    for (const row of additionalGuestRows) {
      const rowErrors = validateGuestFields(row, { required: false })
      if (Object.keys(rowErrors).length > 0) guestErrors[row.id] = rowErrors
    }
    const childErrors = computeChildErrors()
    const { checkInDateError, checkOutDateError } = computeDateErrors()

    setFieldErrors({
      mainGuest: mainGuestErrors,
      source: sourceError,
      rooms: roomErrors,
      roomsGeneral: roomsGeneralError,
      guests: guestErrors,
      children: childErrors,
      checkInDate: checkInDateError,
      checkOutDate: checkOutDateError,
    })

    if (Object.keys(roomErrors).length > 0 || roomsGeneralError || checkInDateError || checkOutDateError || sourceError) {
      return setCurrentStep(1)
    }
    if (Object.keys(mainGuestErrors).length > 0 || Object.keys(guestErrors).length > 0 || Object.keys(childErrors).length > 0) {
      return setCurrentStep(2)
    }

    // Additional guests are entirely optional — a row left blank (no name)
    // just isn't saved at all, rather than becoming a nameless Guest record.
    const additionalGuestsToSave = additionalGuestRows.filter((row) => row.name && row.name.trim().length >= 2)

    const guestIds = []
    try {
      for (const guest of [mainGuest, ...additionalGuestsToSave]) {
        // Editing an already-persisted guest updates it in place (and, for
        // now, only name/phone/address — updateGuest doesn't take a fresh
        // Aadhaar scan/document, so re-scanning during an edit still
        // refreshes these text fields but doesn't replace the file on
        // record). A brand-new row (added during this edit, or Create's
        // only path) still gets its own fresh Guest doc.
        if (guest._existingGuestId) {
          await updateGuest({
            id: guest._existingGuestId,
            name: guest.name,
            phone: guest.phone,
            address: guest.address,
          }).unwrap()
          guestIds.push(guest._existingGuestId)
        } else {
          const { guest: created } = await createGuest(buildGuestBody(guest)).unwrap()
          guestIds.push(created._id)
        }
      }
    } catch (err) {
      setError(err.message)
      return
    }

    const [guestId, ...additionalGuestIds] = guestIds

    const body = {
      propertyId,
      guestId,
      additionalGuestIds,
      source,
      childrenCount,
      children: childDetails.map((row) => ({ name: row.name, age: row.age === "" ? null : Number(row.age) })),
      checkInDate,
      checkOutDate,
      rooms: roomRows.map((row) => ({ roomId: row.roomId, nightlyRate: Number(row.nightlyRate) })),
      advancePaid: advancePaid === "" ? 0 : Number(advancePaid),
      advancePaymentMethod: advancePaid === "" || Number(advancePaid) <= 0 ? null : advancePaymentMethod,
      taxInclusive,
    }
    if (!isEditing) body.idempotencyKey = idempotencyKeyRef.current

    try {
      const { booking: savedBooking } = isEditing
        ? await updateBooking({ id: booking._id, ...body }).unwrap()
        : await createBooking(body).unwrap()
      onCreated(savedBooking)
    } catch (err) {
      // 409 = someone else won the race for one of these rooms/dates between
      // this modal loading and Create being clicked. The server's response
      // carries a freshly computed room list — feed it straight into the
      // cache (no extra round trip) and drop any selected room that's no
      // longer actually available, instead of just erroring and leaving the
      // user to resubmit the exact same now-stale selection.
      if (err.status === 409 && Array.isArray(err.data?.rooms)) {
        const freshRooms = err.data.rooms
        dispatch(
          apiSlice.util.upsertQueryData(
            "listRoomsForDates",
            {
              propertyId,
              checkInDate: debouncedDates.checkInDate,
              checkOutDate: debouncedDates.checkOutDate,
              excludeBookingId: booking?._id,
            },
            { rooms: freshRooms }
          )
        )
        const freshRoomById = new Map(freshRooms.map((r) => [String(r._id), r]))
        setRoomRows((prevRows) =>
          prevRows.filter((row) => {
            const fresh = freshRoomById.get(String(row.roomId))
            return fresh && fresh.housekeepingStatus === "available" && fresh.availableForDates !== false
          })
        )
        setCurrentStep(1)
      }
      setError(err.message)
    }
  }

  const infoSections = (
      <div className="flex flex-col gap-4">
        {/* Ties to the drawer's own full-viewport height (minus header/
            footer/padding) rather than a flat pixel value — a flat value tall
            enough to look right on a big screen forces a pointless scrollbar
            on a short step on a shorter screen, since nothing scrolls into
            view past it (the footer is pinned, not inside this area). */}
        {/* A native <fieldset disabled> instead of a <div> — view-only mode
            disables every nested input/button/textarea/select for free,
            without threading a `disabled` prop through every form control
            in all 3 steps individually. `border-0 p-0 m-0 min-w-0` strips
            the browser's default fieldset chrome so it's visually identical
            to the plain div this replaces. */}
        <fieldset
          disabled={viewOnly}
          className={`flex min-w-0 flex-col gap-4 border-0 p-0 m-0 ${embedded ? "" : "min-h-[calc(100vh-216px)]"}`}
        >
        {(currentStep === 1 || viewOnly || embedded) && (viewOnly ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{STEP_LABELS[0]}</p>
            <InfoGrid>
              <InfoItem label="Source of Booking">{BOOKING_SOURCE_LABELS[source] ?? source}</InfoItem>
              <InfoItem label="Check-in Date">{formatDisplayDate(checkInDate)}</InfoItem>
              <InfoItem label="Check-out Date">{formatDisplayDate(checkOutDate)}</InfoItem>
              <InfoItem label="Adults">{adultsCount}</InfoItem>
              <InfoItem label="Children">{childrenCount}</InfoItem>
            </InfoGrid>
            <Field label="Rooms">
              <div className="flex flex-col gap-2">
                {booking.rooms.map((room, i) => (
                  <div key={i} className="flex items-center justify-between gap-3 rounded-md border border-border px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{room.roomId?.roomNumber ?? "Room"}</p>
                      {room.roomTypeId?.name && (
                        <span className="mt-0.5 inline-flex truncate rounded-md border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                          {room.roomTypeId.name}
                        </span>
                      )}
                    </div>
                    <p className="shrink-0 text-sm font-medium text-foreground">₹{room.nightlyRate.toLocaleString("en-IN")}/night</p>
                  </div>
                ))}
              </div>
            </Field>
          </>
        ) : (
          <>
            {embedded && (
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{STEP_LABELS[0]}</p>
            )}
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

            <div className="grid grid-cols-2 gap-3">
              <Field label="Check-in Date" required error={fieldErrors.checkInDate}>
                <div ref={checkInFieldRef}>
                  <DatePicker
                    value={checkInDate}
                    error={Boolean(fieldErrors.checkInDate)}
                    minDateIso={TODAY_ISO}
                    onChange={(iso) => {
                      setCheckInDate(iso)
                      if (checkOutDate && checkOutDate <= iso) setCheckOutDate(addDays(iso, 1))
                      setRoomRows([])
                      setFieldErrors((prev) => (prev.checkInDate ? { ...prev, checkInDate: null } : prev))
                    }}
                  />
                </div>
              </Field>
              <Field label="Check-out Date" required error={fieldErrors.checkOutDate}>
                <DatePicker
                  value={checkOutDate}
                  error={Boolean(fieldErrors.checkOutDate)}
                  minDateIso={checkInDate ? addDays(checkInDate, 1) : TODAY_ISO}
                  onChange={(iso) => {
                    setCheckOutDate(iso)
                    setRoomRows([])
                    setFieldErrors((prev) => (prev.checkOutDate ? { ...prev, checkOutDate: null } : prev))
                  }}
                />
              </Field>
            </div>

            {checkInDate && checkOutDate && (
              <div
                className={`rounded-md border px-3.5 py-2.5 text-sm ${
                  checkingAvailability
                    ? "border-border bg-nav-surface text-muted"
                    : availableRoomCount > 0
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-danger/30 bg-danger/10 text-danger"
                }`}
              >
                {checkingAvailability
                  ? "Checking availability…"
                  : availableRoomCount > 0
                    ? `${availableRoomCount} room${availableRoomCount === 1 ? "" : "s"} available for these dates.`
                    : "No rooms available for these dates — try different dates or split your stay across multiple rooms."}
              </div>
            )}

            <Field label="Rooms" required error={fieldErrors.roomsGeneral}>
              {!checkInDate || !checkOutDate ? (
                <p className="rounded-md border border-dashed border-border-strong px-3.5 py-4 text-center text-sm text-muted">
                  Select check-in and check-out dates first to see available rooms.
                </p>
              ) : !checkingAvailability && availableRoomCount === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-danger/40 bg-danger/5 px-4 py-6 text-center">
                  <p className="text-sm font-medium text-foreground">No rooms available for these dates.</p>
                  <p className="text-xs text-muted">
                    Try a different date range, or split the stay across more than one booking.
                  </p>
                  <SecondaryButton
                    type="button"
                    onClick={() => checkInFieldRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
                    className="mt-1 !w-auto px-4"
                  >
                    Change dates
                  </SecondaryButton>
                </div>
              ) : (
                <>
                  <RoomMultiSelect
                    rooms={roomsForDates}
                    selectedRoomIds={roomRows.map((row) => row.roomId)}
                    onToggle={handleToggleRoom}
                  />
                  {roomRows.length > 0 && (
                    <div className="mt-3 flex flex-col gap-2">
                      {roomRows.map((row) => {
                        const room = roomsForDates.find((r) => r._id === row.roomId)
                        const rowErrors = fieldErrors.rooms[row.id] ?? {}
                        return (
                          <div
                            key={row.id}
                            className="flex items-center gap-3 rounded-md border border-border bg-nav-surface px-3.5 py-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {room?.roomNumber ?? "Room"}
                              </p>
                              {room?.roomTypeId?.name && (
                                <span className="mt-0.5 inline-flex truncate rounded-md border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                                  {room.roomTypeId.name}
                                </span>
                              )}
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
                            <DeleteIconButton label="Remove room" onClick={() => handleToggleRoom(row.roomId)} />
                          </div>
                        )
                      })}
                    </div>
                  )}
                </>
              )}
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Adults"
                required
                hint={
                  roomRows.length === 0 ? (
                    "Select a room first."
                  ) : (
                    <>
                      Includes the main guest.
                      {maxAdults != null && (
                        <>
                          <br />
                          Max {maxAdults} for the selected room(s).
                        </>
                      )}
                    </>
                  )
                }
              >
                <CounterInput
                  onDecrement={() => commitAdultsCount(adultsCount - 1)}
                  onIncrement={() => commitAdultsCount(adultsCount + 1)}
                  decrementDisabled={roomRows.length === 0 || adultsCount <= 1}
                  incrementDisabled={roomRows.length === 0 || (maxAdults != null && adultsCount >= maxAdults)}
                >
                  <TextInput type="number" readOnly value={adultsCount} className="cursor-default text-center" />
                </CounterInput>
              </Field>
              <Field
                label="Children"
                hint={
                  roomRows.length === 0
                    ? "Select a room first."
                    : maxChildren != null
                      ? `Max ${maxChildren} for the selected room(s).`
                      : undefined
                }
              >
                <CounterInput
                  onDecrement={() => setChildrenCount((n) => Math.max(n - 1, 0))}
                  onIncrement={() => setChildrenCount((n) => (maxChildren != null ? Math.min(n + 1, maxChildren) : n + 1))}
                  decrementDisabled={roomRows.length === 0 || childrenCount <= 0}
                  incrementDisabled={roomRows.length === 0 || (maxChildren != null && childrenCount >= maxChildren)}
                >
                  <TextInput type="number" readOnly value={childrenCount} className="cursor-default text-center" />
                </CounterInput>
              </Field>
            </div>
          </>
        ))}

        {(currentStep === 2 || viewOnly || embedded) && (
          <>
            {embedded && (
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted border-t border-border pt-4">
                {STEP_LABELS[1]}
              </p>
            )}
            <GuestDetailFields
              value={mainGuest}
              errors={fieldErrors.mainGuest}
              onChange={updateMainGuest}
              onExtracted={mergeExtractedFieldsForMain}
              isReturningGuest={mainGuestIsReturning}
              viewOnly={viewOnly}
            />

            {(!viewOnly || additionalGuestRows.length > 0) && (
            <Field label="Other Guests">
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
                    required={false}
                    isReturningGuest={returningGuestRowIds.has(row.id)}
                    viewOnly={viewOnly}
                  />
                ))}
                {!viewOnly && (
                  <DashedAddButton
                    onClick={handleAddGuestRow}
                    disabled={additionalGuestRows.length >= Math.max(adultsCount - 1, 0)}
                  >
                    + Add Guest
                  </DashedAddButton>
                )}
                {!viewOnly && additionalGuestRows.length >= Math.max(adultsCount - 1, 0) && (
                  <p className="text-xs text-muted">
                    {adultsCount - 1 <= 0
                      ? `Increase Adults ${embedded ? "above" : "in Step 1"} to add other guests.`
                      : `Reached the Adults limit set ${embedded ? "above" : "in Step 1"} (${adultsCount - 1}).`}
                  </p>
                )}
              </div>
            </Field>
            )}

            {(!viewOnly || childDetails.length > 0) && (
            <Field label="Children">
              <div className="flex flex-col gap-3">
                {childDetails.map((row, index) => {
                  const rowErrors = fieldErrors.children[row.id] ?? {}
                  return viewOnly ? (
                    <div key={row.id} className="rounded-md border border-border p-3.5 text-sm">
                      <p className="font-medium text-foreground">{row.name || `Child ${index + 1}`}</p>
                      {row.age !== "" && row.age != null && <p className="text-xs text-muted">{row.age} years old</p>}
                    </div>
                  ) : (
                    <div key={row.id} className="grid grid-cols-[1fr_auto_auto] items-start gap-3 rounded-md border border-border p-3.5">
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-label">Child {index + 1} Name</label>
                        <TextInput
                          placeholder="Child's name"
                          value={row.name}
                          onChange={(e) => updateChildRow(row.id, { name: e.target.value })}
                        />
                      </div>
                      <div className="w-24 shrink-0">
                        <label className="mb-1.5 block text-sm font-medium text-label">Age</label>
                        <TextInput
                          type="number"
                          min="0"
                          max="17"
                          placeholder="Age"
                          value={row.age}
                          className={rowErrors.age ? ERROR_CLASS : ""}
                          onChange={(e) => updateChildRow(row.id, { age: e.target.value })}
                        />
                        {rowErrors.age && <p className="mt-1.5 text-xs text-danger">{rowErrors.age}</p>}
                      </div>
                      <div className="pt-6">
                        <DeleteIconButton label="Remove child" onClick={() => handleRemoveChildRow(row.id)} />
                      </div>
                    </div>
                  )
                })}
                {!viewOnly && (
                  <DashedAddButton onClick={handleAddChildRow} disabled={childDetails.length >= childrenCount}>
                    + Add Child
                  </DashedAddButton>
                )}
                {!viewOnly && childDetails.length >= childrenCount && (
                  <p className="text-xs text-muted">
                    {childrenCount <= 0
                      ? `Increase Children ${embedded ? "above" : "in Step 1"} to add children.`
                      : `Reached the Children limit set ${embedded ? "above" : "in Step 1"} (${childrenCount}).`}
                  </p>
                )}
              </div>
            </Field>
            )}
          </>
        )}

        {(currentStep === 3 || viewOnly || embedded) && (viewOnly ? (
          <>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted border-t border-border pt-4">
              {STEP_LABELS[2]}
            </p>
            <InfoGrid cols={2}>
              <InfoItem label="Tax Inclusive">{taxInclusive ? "Yes" : "No"}</InfoItem>
              <InfoItem label="Advance Paid">₹{(Number(advancePaid) || 0).toLocaleString("en-IN")}</InfoItem>
              {Number(advancePaid) > 0 && (
                <InfoItem label="Mode of Payment">{PAYMENT_METHOD_LABELS[advancePaymentMethod] ?? advancePaymentMethod}</InfoItem>
              )}
            </InfoGrid>
          </>
        ) : (
          <>
            {embedded && (
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted border-t border-border pt-4">
                {STEP_LABELS[2]}
              </p>
            )}
            <Toggle label="Tax Inclusive" checked={taxInclusive} onChange={(e) => setTaxInclusive(e.target.checked)} />

            {nights > 0 && (
              <div className="flex flex-col gap-3 rounded-md border border-border bg-nav-surface px-3.5 py-3 text-sm">
                {roomBreakdown.length > 1 && roomBreakdown.map((room) => (
                  <div key={room.id} className="flex flex-col gap-1 border-b border-border pb-3 last:border-b-0 last:pb-0">
                    <p className="truncate font-medium text-foreground">
                      {room.label} ({nights} night{nights !== 1 ? "s" : ""})
                    </p>
                    <div className="flex justify-between text-tertiary">
                      <span>Subtotal</span>
                      <span>₹{room.subtotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between text-tertiary">
                      <span>CGST ({((room.gstRate * 100) / 2).toFixed(1)}%)</span>
                      <span>₹{(room.taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between text-tertiary">
                      <span>SGST ({((room.gstRate * 100) / 2).toFixed(1)}%)</span>
                      <span>₹{(room.taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between font-medium text-foreground">
                      <span>Room Total</span>
                      <span>₹{room.totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                ))}

                <div className="flex justify-between text-tertiary">
                  <span>Subtotal ({nights} night{nights !== 1 ? "s" : ""})</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-tertiary">
                  <span>CGST{singleGstRate != null ? ` (${((singleGstRate * 100) / 2).toFixed(1)}%)` : ""}</span>
                  <span>₹{(taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-tertiary">
                  <span>SGST{singleGstRate != null ? ` (${((singleGstRate * 100) / 2).toFixed(1)}%)` : ""}</span>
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
                <p className="mt-1.5 text-xs text-muted">
                  Optional — amount collected upfront.
                  {totalAmount > 0 && (
                    <>
                      <br />
                      Can't exceed the total (₹{totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}).
                    </>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <div className="w-32">
                  <CurrencyInput
                    min="0"
                    max={totalAmount || undefined}
                    placeholder="0"
                    value={advancePaid}
                    onChange={(e) => {
                      const raw = e.target.value
                      if (raw === "") {
                        setAdvancePaid("")
                        return
                      }
                      const num = Number(raw)
                      if (!Number.isFinite(num)) return
                      const capped = totalAmount > 0 ? Math.min(Math.max(num, 0), totalAmount) : Math.max(num, 0)
                      setAdvancePaid(String(capped))
                    }}
                  />
                </div>
                {Number(advancePaid) > 0 && (
                  <div className="w-36">
                    <Dropdown value={advancePaymentMethod} onChange={setAdvancePaymentMethod} options={PAYMENT_METHOD_OPTIONS} />
                  </div>
                )}
              </div>
            </div>
          </>
        ))}
        </fieldset>

        {error && <ErrorMessage message={error} />}
      </div>
  )

  // Embedded + editable (BookingDetail's in-page Edit, as opposed to its
  // read-only embed): no Drawer/WizardSteps chrome, every section is
  // already shown at once (gated by `embedded` above, not `currentStep`),
  // so there's no Next/Back — just one Save action and the same due-amount
  // summary the Drawer's footer would otherwise show.
  if (embedded) {
    return (
      <>
        {infoSections}
        {!viewOnly && (
          <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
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
                Save Changes
              </PrimaryButton>
            </div>
          </div>
        )}

        {pendingRemoveGuestId != null && (
          <ConfirmDialog
            title="Remove guest?"
            message="Remove this guest from the booking?"
            confirmLabel="Remove"
            onCancel={() => setPendingRemoveGuestId(null)}
            onConfirm={() => {
              setAdditionalGuestRows((rows) => rows.filter((row) => row.id !== pendingRemoveGuestId))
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
      </>
    )
  }

  return (
    <Drawer
      title={
        viewOnly
          ? `Booking Details — ${booking.bookingCode}`
          : isEditing
            ? `Edit Booking — ${booking.bookingCode}`
            : "New Booking"
      }
      onClose={onClose}
      scrollResetKey={currentStep}
      subHeader={
        viewOnly ? null : <WizardSteps steps={STEP_LABELS} current={currentStep} onStepClick={(step) => setCurrentStep(step)} />
      }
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
            {viewOnly ? (
              <SecondaryButton type="button" onClick={onClose} className="!w-auto px-5">
                Close
              </SecondaryButton>
            ) : (
              <>
                {currentStep > 1 && (
                  <SecondaryButton type="button" onClick={handleBack} className="!w-auto px-5">
                    Back
                  </SecondaryButton>
                )}
                {currentStep < 3 ? (
                  <PrimaryButton
                    type="button"
                    onClick={handleNext}
                    disabled={
                      currentStep === 1 &&
                      Boolean(checkInDate) &&
                      Boolean(checkOutDate) &&
                      !checkingAvailability &&
                      availableRoomCount === 0
                    }
                    className="!w-auto px-5"
                  >
                    Next
                  </PrimaryButton>
                ) : (
                  <PrimaryButton type="button" onClick={handleSubmit} loading={submitting} className="!w-auto px-5">
                    {isEditing ? "Save Changes" : "Create Booking"}
                  </PrimaryButton>
                )}
              </>
            )}
          </div>
        </div>
      }
    >
      {infoSections}


      {pendingRemoveGuestId != null && (
        <ConfirmDialog
          title="Remove guest?"
          message="Remove this guest from the booking?"
          confirmLabel="Remove"
          onCancel={() => setPendingRemoveGuestId(null)}
          onConfirm={() => {
            setAdditionalGuestRows((rows) => rows.filter((row) => row.id !== pendingRemoveGuestId))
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
    </Drawer>
  )
}
