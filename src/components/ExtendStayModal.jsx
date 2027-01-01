import { useState } from "react"
import Modal from "./Modal"
import DatePicker from "./DatePicker"
import ErrorMessage from "./ErrorMessage"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import { useChangeCheckoutDateMutation } from "../store/apiSlice"
import { addDays, formatDisplayDate, nightsBetween } from "../lib/date"

// Guest Check-in/Check-out §In-House "Extend Stay" — PRD.md §4.5 "manage
// guest stay extensions". Reuses changeCheckoutDate (booking.controller.js),
// which already handles both directions symmetrically (later = extension,
// earlier = early checkout) via the same free-then-reserve BookingNight
// idiom as Room Transfer, so this one date field covers both cases.
export default function ExtendStayModal({ booking, onClose }) {
  const checkInIso = booking.checkInDate.slice(0, 10)
  const currentCheckOutIso = booking.checkOutDate.slice(0, 10)
  const [checkOutDate, setCheckOutDate] = useState(() => addDays(currentCheckOutIso, 1))
  const [error, setError] = useState("")
  const [changeCheckoutDate, { isLoading }] = useChangeCheckoutDateMutation()

  const nights = checkOutDate ? nightsBetween(checkInIso, checkOutDate) : 0

  const handleConfirm = async () => {
    setError("")
    if (!checkOutDate) return setError("Select a new checkout date.")
    if (checkOutDate === currentCheckOutIso) return setError("Select a different checkout date.")
    try {
      await changeCheckoutDate({ id: booking._id, checkOutDate }).unwrap()
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title="Change Checkout Date" onClose={onClose} maxWidth="max-w-sm">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">
          Current checkout: <span className="font-medium text-foreground">{formatDisplayDate(currentCheckOutIso)}</span>. Pick a
          later date to extend the stay, or an earlier one for an early checkout.
        </p>
        <DatePicker value={checkOutDate} onChange={setCheckOutDate} minDateIso={addDays(checkInIso, 1)} />
        {checkOutDate && (
          <p className="text-xs text-muted">{nights} night{nights !== 1 ? "s" : ""} total.</p>
        )}
        {error && <ErrorMessage message={error} />}
        <div className="flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onClose} disabled={isLoading} className="!w-auto px-4">
            Cancel
          </SecondaryButton>
          <PrimaryButton type="button" onClick={handleConfirm} loading={isLoading} disabled={!checkOutDate} className="!w-auto px-4">
            Save
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  )
}
