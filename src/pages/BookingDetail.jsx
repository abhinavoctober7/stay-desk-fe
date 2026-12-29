import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import Card from "../components/Card"
import StatusBadge from "../components/StatusBadge"
import ErrorMessage from "../components/ErrorMessage"
import SecondaryButton from "../components/SecondaryButton"
import PrimaryButton from "../components/PrimaryButton"
import Spinner from "../components/Spinner"
import DatePicker from "../components/DatePicker"
import Skeleton from "../components/Skeleton"
import TransferRoomModal from "../components/TransferRoomModal"
import CaptureGuestIdCard from "../components/CaptureGuestIdCard"
import CreateReservationModal from "../components/CreateReservationModal"
import { TextArea } from "../components/FormControls"
import { ChevronLeftIcon } from "../components/icons"
import {
  useGetReservationQuery,
  useListRoomsQuery,
  useCancelReservationMutation,
  useMarkNoShowMutation,
  useCheckInReservationMutation,
  useCheckOutReservationMutation,
  useChangeCheckoutDateMutation,
} from "../store/apiSlice"
import { addDays } from "../lib/date"

function noop() {}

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

function BookingDetailSkeleton() {
  return (
    <>
      <Skeleton className="mb-4 h-5 w-32" />
      <Card>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </Card>
    </>
  )
}

// PRD.md §4.4 detail view + cancel, minimal check-in/check-out actions (not
// the full Guest Check-in/Out module, PRD.md §4.5), plus the Booking Module
// payment ledger — "Cash In", ad-hoc charges and discounts against the
// booking's balance. Was a modal (ReservationDetailModal); moved to its own
// route so there's room for what's coming next (room transfer, no-show,
// stay extension, ID capture, invoice, split/merge) without cramming a
// dialog. Mutations below all invalidate this reservation's cache tag, so
// the page re-renders with fresh data automatically — no manual refetch
// plumbing needed.
export default function BookingDetail() {
  const { id } = useParams()
  const { data, isLoading, isError } = useGetReservationQuery(id)
  const reservation = data?.reservation
  // Feeds the embedded read-only Dates/Rooms/Occupancy + Guests + Payment
  // sections below (CreateReservationModal in viewOnly+embedded mode) — same
  // full property room list Create/Edit Booking already use.
  const { data: roomsData } = useListRoomsQuery(reservation?.propertyId, { skip: !reservation?.propertyId })
  const rooms = roomsData?.rooms ?? []

  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const [transferringRoom, setTransferringRoom] = useState(null)
  const [cancelReservation, { isLoading: isCancelSubmitting }] = useCancelReservationMutation()
  const [markNoShow, { isLoading: markingNoShow }] = useMarkNoShowMutation()
  const [checkInReservation, { isLoading: checkingIn }] = useCheckInReservationMutation()
  const [checkOutReservation, { isLoading: checkingOut }] = useCheckOutReservationMutation()
  const submitting = isCancelSubmitting || markingNoShow || checkingIn || checkingOut

  const [editingCheckout, setEditingCheckout] = useState(false)
  const [newCheckOutDate, setNewCheckOutDate] = useState("")
  const [checkoutError, setCheckoutError] = useState("")
  const [changeCheckoutDate, { isLoading: changingCheckout }] = useChangeCheckoutDateMutation()

  if (isLoading) return <BookingDetailSkeleton />

  if (isError || !reservation) {
    return (
      <>
        <Link to="/reservations" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ChevronLeftIcon className="h-4 w-4" /> Back to Bookings
        </Link>
        <Card>
          <ErrorMessage message="Couldn't load this booking." />
        </Card>
      </>
    )
  }

  const canCancel = reservation.status === "confirmed"
  const canMarkNoShow = reservation.status === "confirmed"
  const canCheckIn = reservation.status === "confirmed"
  const canCheckOut = reservation.status === "checked_in"

  const handleNoShow = async () => {
    setError("")
    try {
      await markNoShow(reservation._id).unwrap()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCancel = async () => {
    setError("")
    try {
      await cancelReservation({ id: reservation._id, reason: reason.trim() || null }).unwrap()
      setCancelling(false)
      setReason("")
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCheckIn = async () => {
    setError("")
    try {
      await checkInReservation(reservation._id).unwrap()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCheckOut = async () => {
    setError("")
    try {
      await checkOutReservation(reservation._id).unwrap()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleChangeCheckout = async () => {
    setCheckoutError("")
    if (!newCheckOutDate) return setCheckoutError("Select a checkout date.")
    try {
      await changeCheckoutDate({ id: reservation._id, checkOutDate: newCheckOutDate }).unwrap()
      setEditingCheckout(false)
      setNewCheckOutDate("")
    } catch (err) {
      setCheckoutError(err.message)
    }
  }

  const charges = reservation.charges ?? []
  const discounts = reservation.discounts ?? []
  const payments = reservation.payments ?? []
  const amountPaid = reservation.advancePaid + payments.reduce((sum, p) => sum + p.amount, 0)

  return (
    <>
      <Link to="/reservations" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ChevronLeftIcon className="h-4 w-4" /> Back to Bookings
      </Link>

      <Card title={reservation.reservationCode}>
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

          {/* Same Dates/Rooms & Occupancy, Guests, and Payment-config sections
              Create/Edit Booking show — reused as-is (embedded, read-only)
              rather than re-describing that data in a different layout. */}
          <CreateReservationModal
            reservation={reservation}
            rooms={rooms}
            propertyId={reservation.propertyId}
            viewOnly
            embedded
            onClose={noop}
            onCreated={noop}
          />

          {["confirmed", "checked_in"].includes(reservation.status) && (
            <CaptureGuestIdCard guest={reservation.guestId} />
          )}

          {reservation.status === "checked_in" && (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Room Status</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {reservation.rooms.map((room, i) => {
                  const checkedInAt = formatDateTime(room.checkIn?.actualDatetime)
                  return (
                    <div key={i} className="rounded-md border border-border px-3.5 py-2.5 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground">Room {room.roomId?.roomNumber}</span>
                        {checkedInAt && <span className="text-xs text-muted">Checked in {checkedInAt}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setTransferringRoom(room)}
                        className="mt-1.5 text-xs font-medium text-accent hover:text-accent-hover"
                      >
                        Transfer Room
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {editingCheckout && (
            <div className="flex flex-col gap-2 rounded-md border border-border px-3.5 py-3 text-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">Change Checkout Date</p>
              <div className="flex flex-wrap items-center gap-2">
                <div className="w-44">
                  <DatePicker
                    value={newCheckOutDate}
                    onChange={setNewCheckOutDate}
                    minDateIso={addDays(reservation.checkInDate.slice(0, 10), 1)}
                  />
                </div>
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setEditingCheckout(false)
                    setCheckoutError("")
                  }}
                  className="!w-auto px-4"
                >
                  Cancel
                </SecondaryButton>
                <PrimaryButton
                  type="button"
                  onClick={handleChangeCheckout}
                  loading={changingCheckout}
                  className="!w-auto px-4"
                >
                  Update Checkout
                </PrimaryButton>
              </div>
              {checkoutError && <ErrorMessage message={checkoutError} />}
            </div>
          )}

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
          </div>

          {reservation.status === "cancelled" && reservation.cancellationReason && (
            <p className="text-sm text-danger">Cancelled: {reservation.cancellationReason}</p>
          )}

          {!cancelling && error && <ErrorMessage message={error} />}

          {(canCheckIn || canCheckOut || canCancel || canMarkNoShow) && (
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              {!cancelling ? (
                <div className="flex gap-3">
                  {canCheckIn && (
                    <button
                      type="button"
                      onClick={handleCheckIn}
                      disabled={submitting}
                      className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:px-8"
                    >
                      {submitting ? <Spinner className="h-5 w-5" /> : "Check In"}
                    </button>
                  )}
                  {canCheckOut && (
                    <button
                      type="button"
                      onClick={handleCheckOut}
                      disabled={submitting}
                      className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:px-8"
                    >
                      {submitting ? <Spinner className="h-5 w-5" /> : "Check Out"}
                    </button>
                  )}
                  {reservation.status === "checked_in" && !editingCheckout && (
                    <div className="shrink-0">
                      <SecondaryButton
                        type="button"
                        onClick={() => {
                          setNewCheckOutDate(reservation.checkOutDate.slice(0, 10))
                          setEditingCheckout(true)
                        }}
                        className="px-4"
                      >
                        Extend / Early Checkout
                      </SecondaryButton>
                    </div>
                  )}
                  {canMarkNoShow && (
                    <div className="shrink-0">
                      <SecondaryButton type="button" onClick={handleNoShow} loading={markingNoShow} disabled={submitting} className="px-4">
                        Mark No-Show
                      </SecondaryButton>
                    </div>
                  )}
                  {canCancel && (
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
      </Card>

      {transferringRoom && (
        <TransferRoomModal reservation={reservation} room={transferringRoom} onClose={() => setTransferringRoom(null)} />
      )}
    </>
  )
}
