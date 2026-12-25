import { useState } from "react"
import Modal from "./Modal"
import GuestPicker from "./GuestPicker"
import AadhaarScanInput from "./AadhaarScanInput"
import DatePicker from "./DatePicker"
import Dropdown from "./Dropdown"
import { TextInput, TextArea, Field } from "./FormControls"
import DeleteIconButton from "./DeleteIconButton"
import DashedAddButton from "./DashedAddButton"
import ErrorMessage from "./ErrorMessage"
import ConfirmDialog from "./ConfirmDialog"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import { useCreateReservationMutation, useCreateGuestMutation } from "../store/apiSlice"
import { addDays, nightsBetween } from "../lib/date"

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
  const [guest, setGuest] = useState(null)
  const [checkInDate, setCheckInDate] = useState("")
  const [checkOutDate, setCheckOutDate] = useState("")
  const [roomRows, setRoomRows] = useState([emptyRow()])
  const [advancePaid, setAdvancePaid] = useState("")
  const [error, setError] = useState("")
  const [pendingRemoveIndex, setPendingRemoveIndex] = useState(null)
  const [createReservation, { isLoading: submitting }] = useCreateReservationMutation()

  // New-guest section — always visible next to the search picker (not a
  // nested/hidden mode) so the Aadhaar scan autofetch is front and center.
  const [newGuest, setNewGuest] = useState(emptyNewGuest())
  const [idScanFile, setIdScanFile] = useState(null)
  const [newGuestError, setNewGuestError] = useState("")
  const [createGuest, { isLoading: creatingGuest }] = useCreateGuestMutation()

  const handleAddGuest = async () => {
    setNewGuestError("")
    if (!newGuest.name || newGuest.name.trim().length < 2) {
      setNewGuestError("Enter a valid guest name.")
      return
    }
    try {
      // A scan file means the request has to go as multipart form data (not
      // JSON) — fetchBaseQuery detects a FormData body and lets the browser
      // set the multipart content-type/boundary itself.
      let body = newGuest
      if (idScanFile) {
        body = new FormData()
        Object.entries(newGuest).forEach(([key, value]) => body.append(key, value))
        body.append("idScan", idScanFile)
      }
      const { guest: created } = await createGuest(body).unwrap()
      setGuest(created)
      setNewGuest(emptyNewGuest())
      setIdScanFile(null)
    } catch (err) {
      setNewGuestError(err.message)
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
  const subtotal = roomRows.reduce((sum, row) => sum + (Number(row.nightlyRate) || 0) * Math.max(nights, 0), 0)

  const handleSubmit = async () => {
    setError("")
    if (!guest) return setError("Select or add a guest.")
    if (!checkInDate || !checkOutDate) return setError("Select check-in and check-out dates.")
    if (nights < 1) return setError("Check-out date must be after check-in date.")
    if (roomRows.some((row) => !row.roomId)) return setError("Select a room for every row.")
    if (roomRows.some((row) => row.nightlyRate === "" || Number(row.nightlyRate) < 0)) {
      return setError("Enter a valid nightly rate for every room.")
    }

    try {
      const { reservation } = await createReservation({
        propertyId,
        guestId: guest._id,
        checkInDate,
        checkOutDate,
        rooms: roomRows.map((row) => ({ roomId: row.roomId, nightlyRate: Number(row.nightlyRate) })),
        advancePaid: advancePaid === "" ? 0 : Number(advancePaid),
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
        <div className="flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onClose} className="!w-auto px-5">
            Cancel
          </SecondaryButton>
          <PrimaryButton type="button" onClick={handleSubmit} loading={submitting} className="!w-auto px-5">
            Create Booking
          </PrimaryButton>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Guest" required>
          <GuestPicker value={guest} onSelect={setGuest} />
        </Field>

        {!guest && (
          <div className="rounded-md border border-dashed border-border p-3.5">
            <p className="mb-2.5 text-xs font-medium uppercase tracking-wide text-muted">New Guest</p>
            <div className="flex flex-col gap-2.5">
              <TextInput
                placeholder="Guest name"
                value={newGuest.name}
                onChange={(e) => setNewGuest((g) => ({ ...g, name: e.target.value }))}
              />
              <TextInput
                placeholder="Phone (optional)"
                value={newGuest.phone}
                onChange={(e) => setNewGuest((g) => ({ ...g, phone: e.target.value }))}
              />

              <AadhaarScanInput
                onFileChange={setIdScanFile}
                onExtracted={(fields) =>
                  setNewGuest((g) => ({
                    ...g,
                    name: fields.name || g.name,
                    phone: fields.phone || g.phone,
                    aadhaarNumber: fields.aadhaarNumber || g.aadhaarNumber,
                    address: fields.address || g.address,
                  }))
                }
              />
              <TextInput
                placeholder="Aadhaar number (optional)"
                value={newGuest.aadhaarNumber}
                onChange={(e) => setNewGuest((g) => ({ ...g, aadhaarNumber: e.target.value }))}
              />
              <TextArea
                rows={2}
                placeholder="Address (optional)"
                value={newGuest.address}
                onChange={(e) => setNewGuest((g) => ({ ...g, address: e.target.value }))}
              />

              {newGuestError && <ErrorMessage message={newGuestError} />}
              <SecondaryButton type="button" onClick={handleAddGuest} loading={creatingGuest} className="!w-auto self-start px-4">
                Add Guest
              </SecondaryButton>
            </div>
          </div>
        )}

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
                    placeholder="Nightly rate"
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

        <Field label="Advance Paid" hint="Optional — amount collected upfront.">
          <div className="w-40">
            <TextInput type="number" min="0" placeholder="0" value={advancePaid} onChange={(e) => setAdvancePaid(e.target.value)} />
          </div>
        </Field>

        {nights > 0 && (
          <div className="flex flex-col gap-1 rounded-md border border-border bg-nav-surface px-3.5 py-3 text-sm">
            <div className="flex justify-between font-medium text-foreground">
              <span>Total ({nights} night{nights !== 1 ? "s" : ""})</span>
              <span>₹{subtotal.toLocaleString("en-IN")}</span>
            </div>
          </div>
        )}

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
