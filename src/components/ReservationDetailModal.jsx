import { useState } from "react"
import Modal from "./Modal"
import StatusBadge from "./StatusBadge"
import ErrorMessage from "./ErrorMessage"
import SecondaryButton from "./SecondaryButton"
import Spinner from "./Spinner"
import { TextArea } from "./FormControls"
import {
  useCancelReservationMutation,
  useCheckInReservationMutation,
  useCheckOutReservationMutation,
} from "../store/apiSlice"
import { formatDisplayDate } from "../lib/date"

function formatDateTime(value) {
  if (!value) return null
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
}

// PRD.md §4.4 detail view + cancel, plus minimal check-in/check-out actions
// (not the full Guest Check-in/Out module, PRD.md §4.5 — just enough to
// drive the two automatic room-status transitions in PRD.md §4.2).
// Authorization here = any signed-in staff user, same as every other
// tenant-scoped action in this app — there's no separate approval step built.
export default function ReservationDetailModal({ reservation, onClose, onChanged }) {
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const [cancelReservation, { isLoading: isCancelSubmitting }] = useCancelReservationMutation()
  const [checkInReservation, { isLoading: checkingIn }] = useCheckInReservationMutation()
  const [checkOutReservation, { isLoading: checkingOut }] = useCheckOutReservationMutation()
  const submitting = isCancelSubmitting || checkingIn || checkingOut

  const canCancel = reservation.status === "confirmed"
  const canCheckIn = reservation.status === "confirmed"
  const canCheckOut = reservation.status === "checked_in"

  const handleCancel = async () => {
    setError("")
    try {
      const { reservation: updated } = await cancelReservation({ id: reservation._id, reason: reason.trim() || null }).unwrap()
      onChanged(updated)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCheckIn = async () => {
    setError("")
    try {
      const { reservation: updated } = await checkInReservation(reservation._id).unwrap()
      onChanged(updated)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCheckOut = async () => {
    setError("")
    try {
      const { reservation: updated } = await checkOutReservation(reservation._id).unwrap()
      onChanged(updated)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Modal title={reservation.reservationCode} onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-base font-semibold text-foreground">{reservation.guestId?.name}</p>
            <p className="text-sm text-muted">
              {[reservation.guestId?.phone, reservation.guestId?.email].filter(Boolean).join(" · ") || "No contact details"}
            </p>
          </div>
          <StatusBadge status={reservation.status} />
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-md border border-border bg-nav-surface px-4 py-3 text-sm">
          <div>
            <p className="text-xs text-muted">Check-in</p>
            <p className="font-medium text-foreground">{formatDisplayDate(reservation.checkInDate.slice(0, 10))}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Check-out</p>
            <p className="font-medium text-foreground">{formatDisplayDate(reservation.checkOutDate.slice(0, 10))}</p>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Rooms</p>
          <div className="flex flex-col gap-2">
            {reservation.rooms.map((room, i) => {
              const checkedInAt = formatDateTime(room.checkIn?.actualDatetime)
              const checkedOutAt = formatDateTime(room.checkOut?.actualDatetime)
              return (
                <div key={i} className="rounded-md border border-border px-3.5 py-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-foreground">
                      Room {room.roomId?.roomNumber} · {room.roomTypeId?.name}
                    </span>
                    <span className="text-muted">₹{room.nightlyRate.toLocaleString("en-IN")}/night</span>
                  </div>
                  {(checkedInAt || checkedOutAt) && (
                    <p className="mt-1 text-xs text-muted">
                      {checkedInAt && <>Checked in {checkedInAt}</>}
                      {checkedInAt && checkedOutAt && " · "}
                      {checkedOutAt && <>Checked out {checkedOutAt}</>}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 rounded-md border border-border bg-nav-surface px-3.5 py-3 text-sm">
          <div className="flex justify-between text-tertiary">
            <span>Subtotal</span>
            <span>₹{reservation.pricing.subtotal.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between text-tertiary">
            <span>Tax</span>
            <span>₹{reservation.pricing.taxAmount.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between font-medium text-foreground">
            <span>Total</span>
            <span>₹{reservation.pricing.totalAmount.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-1.5 text-tertiary">
            <span>Advance Paid</span>
            <span>₹{reservation.advancePaid.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between font-medium text-warning">
            <span>Balance Due</span>
            <span>₹{reservation.balanceDue.toLocaleString("en-IN")}</span>
          </div>
        </div>

        {reservation.status === "cancelled" && reservation.cancellationReason && (
          <p className="text-sm text-danger">Cancelled: {reservation.cancellationReason}</p>
        )}

        {!cancelling && error && <ErrorMessage message={error} />}

        {(canCheckIn || canCheckOut || canCancel) && (
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            {!cancelling ? (
              <div className="flex gap-3">
                {canCheckIn && (
                  <button
                    type="button"
                    onClick={handleCheckIn}
                    disabled={submitting}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? <Spinner className="h-5 w-5" /> : "Check In"}
                  </button>
                )}
                {canCheckOut && (
                  <button
                    type="button"
                    onClick={handleCheckOut}
                    disabled={submitting}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? <Spinner className="h-5 w-5" /> : "Check Out"}
                  </button>
                )}
                {canCancel && (
                  // Wrapped (not a width className override) — SecondaryButton's
                  // own `w-full` would otherwise fight the sibling buttons'
                  // `flex-1` for space, per the cascade-conflict note in
                  // FormControls.jsx.
                  <div className="shrink-0">
                    <SecondaryButton type="button" onClick={() => setCancelling(true)} className="px-4">
                      Cancel Reservation
                    </SecondaryButton>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <TextArea
                  rows={2}
                  placeholder="Reason for cancellation (optional)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                {error && <ErrorMessage message={error} />}
                <div className="flex gap-3">
                  <SecondaryButton type="button" onClick={() => setCancelling(false)} className="!w-auto px-4">
                    Back
                  </SecondaryButton>
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={submitting}
                    className="flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-danger-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? <Spinner className="h-5 w-5" /> : "Confirm Cancellation"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
