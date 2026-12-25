import { useState } from "react"
import Modal from "./Modal"
import StatusBadge from "./StatusBadge"
import ErrorMessage from "./ErrorMessage"
import SecondaryButton from "./SecondaryButton"
import PrimaryButton from "./PrimaryButton"
import Spinner from "./Spinner"
import Dropdown from "./Dropdown"
import { TextArea, TextInput } from "./FormControls"
import {
  useCancelReservationMutation,
  useCheckInReservationMutation,
  useCheckOutReservationMutation,
  useAddReservationPaymentMutation,
  useAddReservationChargeMutation,
  useAddReservationDiscountMutation,
} from "../store/apiSlice"
import { formatDisplayDate } from "../lib/date"
import { BOOKING_SOURCE_LABELS } from "../lib/reservationOptions"

function formatDateTime(value) {
  if (!value) return null
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
}

const PAYMENT_METHOD_OPTIONS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
]
const PAYMENT_METHOD_LABELS = Object.fromEntries(PAYMENT_METHOD_OPTIONS.map((o) => [o.value, o.label]))

// PRD.md §4.4 detail view + cancel, minimal check-in/check-out actions (not
// the full Guest Check-in/Out module, PRD.md §4.5), plus the Booking Module
// payment ledger — "Cash In", ad-hoc charges and discounts against the
// booking's balance. Authorization here = any signed-in staff user, same as
// every other tenant-scoped action in this app.
export default function ReservationDetailModal({ reservation, onClose, onChanged }) {
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const [cancelReservation, { isLoading: isCancelSubmitting }] = useCancelReservationMutation()
  const [checkInReservation, { isLoading: checkingIn }] = useCheckInReservationMutation()
  const [checkOutReservation, { isLoading: checkingOut }] = useCheckOutReservationMutation()
  const submitting = isCancelSubmitting || checkingIn || checkingOut

  // "charge" | "discount" | "payment" | null — only one inline ledger form
  // open at a time, toggled by the action row below the summary.
  const [activeAction, setActiveAction] = useState(null)
  const [ledgerLabel, setLedgerLabel] = useState("")
  const [ledgerAmount, setLedgerAmount] = useState("")
  const [ledgerNote, setLedgerNote] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("cash")
  const [ledgerError, setLedgerError] = useState("")
  const [addPayment, { isLoading: addingPayment }] = useAddReservationPaymentMutation()
  const [addCharge, { isLoading: addingCharge }] = useAddReservationChargeMutation()
  const [addDiscount, { isLoading: addingDiscount }] = useAddReservationDiscountMutation()
  const ledgerSubmitting = addingPayment || addingCharge || addingDiscount

  const canCancel = reservation.status === "confirmed"
  const canCheckIn = reservation.status === "confirmed"
  const canCheckOut = reservation.status === "checked_in"
  const canEditLedger = reservation.status !== "cancelled"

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

  const resetLedgerForm = () => {
    setActiveAction(null)
    setLedgerLabel("")
    setLedgerAmount("")
    setLedgerNote("")
    setPaymentMethod("cash")
    setLedgerError("")
  }

  const toggleLedgerAction = (action) => {
    resetLedgerForm()
    if (action !== activeAction) setActiveAction(action)
  }

  const handleLedgerSubmit = async () => {
    setLedgerError("")
    const amount = Number(ledgerAmount)

    if (activeAction === "payment") {
      if (!Number.isFinite(amount) || amount <= 0) return setLedgerError("Enter a valid payment amount.")
      try {
        const { reservation: updated } = await addPayment({
          id: reservation._id,
          amount,
          method: paymentMethod,
          note: ledgerNote.trim() || undefined,
        }).unwrap()
        onChanged(updated)
        resetLedgerForm()
      } catch (err) {
        setLedgerError(err.message)
      }
      return
    }

    const label = ledgerLabel.trim()
    if (!label) return setLedgerError(`Enter a label for the ${activeAction}.`)
    if (!Number.isFinite(amount) || amount <= 0) return setLedgerError(`Enter a valid ${activeAction} amount.`)

    try {
      const mutate = activeAction === "charge" ? addCharge : addDiscount
      const { reservation: updated } = await mutate({ id: reservation._id, label, amount }).unwrap()
      onChanged(updated)
      resetLedgerForm()
    } catch (err) {
      setLedgerError(err.message)
    }
  }

  const charges = reservation.charges ?? []
  const discounts = reservation.discounts ?? []
  const payments = reservation.payments ?? []
  const amountPaid = reservation.advancePaid + payments.reduce((sum, p) => sum + p.amount, 0)

  // Every room carries the same additional-guest list (no per-room
  // assignment UI), so dedupe across rooms — and exclude the primary guest,
  // in case they ever end up in the list too.
  const additionalGuests = []
  const seenGuestIds = new Set([String(reservation.guestId?._id)])
  for (const room of reservation.rooms) {
    for (const guest of room.guestIds ?? []) {
      if (!seenGuestIds.has(String(guest._id))) {
        seenGuestIds.add(String(guest._id))
        additionalGuests.push(guest)
      }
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
          {reservation.source && (
            <div>
              <p className="text-xs text-muted">Source</p>
              <p className="font-medium text-foreground">{BOOKING_SOURCE_LABELS[reservation.source] ?? reservation.source}</p>
            </div>
          )}
          {reservation.childrenCount > 0 && (
            <div>
              <p className="text-xs text-muted">Children</p>
              <p className="font-medium text-foreground">
                {reservation.childrenCount}
                {reservation.children?.length > 0 && (
                  <span className="font-normal text-muted">
                    {" "}
                    ({reservation.children
                      .map((c) => [c.name, c.age != null ? `${c.age}y` : null].filter(Boolean).join(", "))
                      .filter(Boolean)
                      .join("; ")}
                    )
                  </span>
                )}
              </p>
            </div>
          )}
        </div>

        {additionalGuests.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
              Additional Guests ({additionalGuests.length})
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {additionalGuests.map((guest) => (
                <div key={guest._id} className="rounded-md border border-border px-3.5 py-2 text-sm">
                  <p className="font-medium text-foreground">{guest.name}</p>
                  <p className="text-xs text-muted">{guest.phone || "No contact details"}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Rooms</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {reservation.rooms.map((room, i) => {
              const checkedInAt = formatDateTime(room.checkIn?.actualDatetime)
              const checkedOutAt = formatDateTime(room.checkOut?.actualDatetime)
              return (
                <div key={i} className="rounded-md border border-border px-3.5 py-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">Room {room.roomId?.roomNumber}</span>
                    <span className="text-muted">₹{room.nightlyRate.toLocaleString("en-IN")}/night</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{room.roomTypeId?.name}</p>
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
          <p className="mb-0.5 text-xs font-medium uppercase tracking-wide text-muted">Payment Summary</p>

          <div className="flex justify-between text-tertiary">
            <span>Room Charges</span>
            <span>₹{reservation.pricing.subtotal.toLocaleString("en-IN")}</span>
          </div>
          {/* GST on room rent (SAC 996311) — 5% at/below ₹7,500/night, 18%
              above, decided per room per night (reservation.controller.js
              computePricing). Hidden only for the rare booking with no
              taxable rent at all. */}
          {reservation.pricing.taxAmount > 0 && (
            <>
              <div className="flex justify-between text-tertiary">
                <span>CGST</span>
                <span>₹{(reservation.pricing.taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-tertiary">
                <span>SGST</span>
                <span>₹{(reservation.pricing.taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
              </div>
            </>
          )}
          {charges.map((charge, i) => (
            <div key={`charge-${i}`} className="flex justify-between text-tertiary">
              <span>{charge.label}</span>
              <span>+₹{charge.amount.toLocaleString("en-IN")}</span>
            </div>
          ))}
          {discounts.map((discount, i) => (
            <div key={`discount-${i}`} className="flex justify-between text-tertiary">
              <span>{discount.label}</span>
              <span>-₹{discount.amount.toLocaleString("en-IN")}</span>
            </div>
          ))}

          <div className="flex justify-between border-t border-border pt-1.5 font-medium text-foreground">
            <span>Total Amount</span>
            <span>₹{reservation.pricing.totalAmount.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between text-tertiary">
            <span>Amount Paid</span>
            <span>₹{amountPaid.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between font-medium text-warning">
            <span>Payment Due</span>
            <span>₹{reservation.balanceDue.toLocaleString("en-IN")}</span>
          </div>

          {payments.length > 0 && (
            <div className="mt-1 flex flex-col gap-1 border-t border-border pt-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Payments</p>
              {payments.map((payment, i) => (
                <div key={i} className="flex justify-between gap-3 text-xs text-tertiary">
                  <span className="truncate">
                    {formatDateTime(payment.recordedAt)} · {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                    {payment.note ? ` — ${payment.note}` : ""}
                  </span>
                  <span className="shrink-0">₹{payment.amount.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>
          )}

          {canEditLedger && (
            <div className="mt-2 flex flex-wrap gap-2 border-t border-border pt-2.5">
              <button
                type="button"
                onClick={() => toggleLedgerAction("charge")}
                className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-border-hover"
              >
                + Add Charge
              </button>
              <button
                type="button"
                onClick={() => toggleLedgerAction("discount")}
                className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-border-hover"
              >
                + Add Discount
              </button>
              <button
                type="button"
                onClick={() => toggleLedgerAction("payment")}
                className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-border-hover"
              >
                Cash In
              </button>
            </div>
          )}

          {activeAction && (
            <div className="mt-2 flex flex-col gap-2 border-t border-border pt-2.5">
              {(activeAction === "charge" || activeAction === "discount") && (
                <>
                  <TextInput
                    placeholder={activeAction === "charge" ? "Charge label (e.g. Room Service)" : "Discount label (e.g. Loyalty Discount)"}
                    value={ledgerLabel}
                    onChange={(e) => setLedgerLabel(e.target.value)}
                  />
                  <TextInput
                    type="number"
                    min="0"
                    placeholder="Amount"
                    value={ledgerAmount}
                    onChange={(e) => setLedgerAmount(e.target.value)}
                  />
                </>
              )}
              {activeAction === "payment" && (
                <>
                  <TextInput
                    type="number"
                    min="0"
                    placeholder="Amount received"
                    value={ledgerAmount}
                    onChange={(e) => setLedgerAmount(e.target.value)}
                  />
                  <Dropdown value={paymentMethod} onChange={setPaymentMethod} options={PAYMENT_METHOD_OPTIONS} />
                  <TextInput placeholder="Note (optional)" value={ledgerNote} onChange={(e) => setLedgerNote(e.target.value)} />
                </>
              )}
              {ledgerError && <ErrorMessage message={ledgerError} />}
              <div className="flex gap-2">
                <SecondaryButton type="button" onClick={resetLedgerForm} className="!w-auto px-4">
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="button" onClick={handleLedgerSubmit} loading={ledgerSubmitting} className="!w-auto px-4">
                  Save
                </PrimaryButton>
              </div>
            </div>
          )}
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
                      Cancel Booking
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
