import { useState } from "react"
import Modal from "./Modal"
import SegmentedTabs from "./SegmentedTabs"
import { TextArea } from "./FormControls"
import SecondaryButton from "./SecondaryButton"
import Spinner from "./Spinner"
import { useCancelBookingMutation } from "../store/apiSlice"

// Cancel from Check-In/Check-Out's Arrivals tab — an arrival is always a
// confirmed booking, which bookings-prd.md §4.2's cancel rule already
// allows. Same optional-reason-before-confirming flow Booking Detail
// uses (bookings-prd.md §5), not a bare confirm, so staff can still record
// why without leaving this module for it.
//
// Refund Yes/No (only shown when there's an advance to refund) records
// staff's decision on `booking.advanceRefunded` — no real money moves here,
// there's no payment gateway or cancellation-policy config to calculate a
// refund amount from, so this is purely "did we give it back" for the record.
export default function CancelBookingModal({ booking, onClose }) {
  const [reason, setReason] = useState("")
  const [refunded, setRefunded] = useState(false)
  const [cancelBooking, { isLoading }] = useCancelBookingMutation()
  const hasAdvance = booking.advancePaid > 0

  const handleConfirm = async () => {
    try {
      await cancelBooking({ id: booking._id, reason: reason.trim() || null, refunded: hasAdvance ? refunded : null }).unwrap()
      onClose()
    } catch {
      // handled by toastMiddleware
    }
  }

  return (
    <Modal title="Cancel Booking" onClose={onClose} maxWidth="max-w-md">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">
          Cancel {booking.guestId?.name ?? "this guest"}&rsquo;s booking ({booking.bookingCode})? This can&rsquo;t be undone.
        </p>
        {hasAdvance && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-border px-3.5 py-2.5 text-sm">
            <span className="text-foreground">Refund ₹{booking.advancePaid.toLocaleString("en-IN")} advance?</span>
            <SegmentedTabs
              value={refunded ? "yes" : "no"}
              onChange={(v) => setRefunded(v === "yes")}
              tabs={[
                { value: "no", label: "No" },
                { value: "yes", label: "Yes" },
              ]}
            />
          </div>
        )}
        <TextArea
          rows={2}
          placeholder="Reason for cancellation (optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-3">
          <SecondaryButton type="button" onClick={onClose} disabled={isLoading} className="!w-auto px-4">
            Back
          </SecondaryButton>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-danger-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? <Spinner className="h-5 w-5" /> : "Confirm Cancellation"}
          </button>
        </div>
      </div>
    </Modal>
  )
}
