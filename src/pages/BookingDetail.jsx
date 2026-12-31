import { useState } from "react"
import { Link, useParams, useLocation } from "react-router-dom"
import Card from "../components/Card"
import StatusBadge from "../components/StatusBadge"
import ErrorMessage from "../components/ErrorMessage"
import SecondaryButton from "../components/SecondaryButton"
import Spinner from "../components/Spinner"
import Skeleton from "../components/Skeleton"
import TransferRoomModal from "../components/TransferRoomModal"
import CreateBookingModal from "../components/CreateBookingModal"
import { TextArea } from "../components/FormControls"
import { ChevronLeftIcon } from "../components/icons"
import {
  useGetBookingQuery,
  useListRoomsQuery,
  useCancelBookingMutation,
  useMarkNoShowMutation,
} from "../store/apiSlice"
import { toISODate } from "../lib/date"

function formatDateTime(value) {
  if (!value) return null
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
}

// Chains every "room_transferred" history entry (each one logged as
// "Room <old> → Room <new>") into a single oldest-to-newest trail, e.g.
// "Room 307 → Room 404 → Room 506" after two transfers.
function buildRoomTransferChain(history) {
  const transfers = (history ?? []).filter((h) => h.action === "room_transferred" && h.note?.includes("→"))
  if (transfers.length === 0) return null
  const chain = [transfers[0].note.split("→")[0].trim()]
  for (const t of transfers) chain.push(t.note.split("→")[1].trim())
  return chain.join(" → ")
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
// booking's balance. Was a modal (BookingDetailModal); moved to its own
// route so there's room for what's coming next (room transfer, no-show,
// stay extension, ID capture, invoice, split/merge) without cramming a
// dialog. Mutations below all invalidate this booking's cache tag, so
// the page re-renders with fresh data automatically — no manual refetch
// plumbing needed.
export default function BookingDetail() {
  const { id } = useParams()
  const location = useLocation()
  const { data, isLoading, isError } = useGetBookingQuery(id)
  const booking = data?.booking
  // Feeds the embedded Dates/Rooms/Occupancy + Guests + Payment sections
  // below (CreateBookingModal in embedded mode, viewOnly or not
  // depending on `isEditing`) — same full property room list Create/Edit
  // Booking already use.
  const { data: roomsData } = useListRoomsQuery(booking?.propertyId, { skip: !booking?.propertyId })
  const rooms = roomsData?.rooms ?? []

  // The Bookings list's Edit icon navigates here with `state: { edit: true }`
  // so it lands already in edit mode — same page View uses, just editable,
  // rather than popping a separate Drawer wizard. Read once; after that this
  // is plain in-page state toggled by the Edit/Cancel buttons below.
  const [isEditing, setIsEditing] = useState(() => Boolean(location.state?.edit))
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const [transferringRoom, setTransferringRoom] = useState(null)
  const [cancelBooking, { isLoading: isCancelSubmitting }] = useCancelBookingMutation()
  const [markNoShow, { isLoading: markingNoShow }] = useMarkNoShowMutation()
  const submitting = isCancelSubmitting || markingNoShow

  if (isLoading) return <BookingDetailSkeleton />

  if (isError || !booking) {
    return (
      <>
        <Link to="/bookings" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ChevronLeftIcon className="h-4 w-4" /> Back to Bookings
        </Link>
        <Card>
          <ErrorMessage message="Couldn't load this booking." />
        </Card>
      </>
    )
  }

  // Cancel is allowed from checked_in too — an explicit override of the
  // usual "once they've arrived, use Check Out instead" rule, so this can
  // erase a real stay's billing/history rather than converting it to a
  // checkout. See booking.controller.js's cancelBooking.
  const canCancel = ["confirmed", "checked_in"].includes(booking.status)
  const canMarkNoShow = booking.status === "confirmed" && booking.checkInDate.slice(0, 10) < toISODate(new Date())

  const handleNoShow = async () => {
    setError("")
    try {
      await markNoShow(booking._id).unwrap()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCancel = async () => {
    setError("")
    try {
      await cancelBooking({ id: booking._id, reason: reason.trim() || null }).unwrap()
      setCancelling(false)
      setReason("")
    } catch (err) {
      setError(err.message)
    }
  }

  const charges = booking.charges ?? []
  const discounts = booking.discounts ?? []
  const payments = booking.payments ?? []
  const amountPaid = booking.advancePaid + payments.reduce((sum, p) => sum + p.amount, 0)
  const roomTransferChain = buildRoomTransferChain(booking.history)

  return (
    <>
      <Link to="/bookings" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ChevronLeftIcon className="h-4 w-4" /> Back to Bookings
      </Link>

      <Card title={booking.bookingCode}>
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-base font-semibold text-foreground">{booking.guestId?.name}</p>
              <p className="text-sm text-muted">
                {[booking.guestId?.phone, booking.guestId?.email].filter(Boolean).join(" · ") || "No contact details"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <StatusBadge status={booking.status} />
              {!isEditing && booking.status === "confirmed" && (
                <SecondaryButton type="button" onClick={() => setIsEditing(true)} className="!w-auto px-4">
                  Edit Booking
                </SecondaryButton>
              )}
            </div>
          </div>

          {/* Same Dates/Rooms & Occupancy, Guests, and Payment-config sections
              Create/Edit Booking show — reused as-is (embedded) rather than
              re-describing that data in a different layout. `isEditing` just
              flips `viewOnly` — same page, same component, real inputs
              instead of plain text while editing. */}
          <CreateBookingModal
            booking={booking}
            rooms={rooms}
            propertyId={booking.propertyId}
            viewOnly={!isEditing}
            embedded
            onClose={() => setIsEditing(false)}
            onCreated={() => setIsEditing(false)}
          />

          {!isEditing && booking.status === "checked_in" && (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Room Status</p>
              {roomTransferChain && (
                <p className="mb-2.5 text-xs text-muted">
                  Transfer history: <span className="font-medium text-foreground">{roomTransferChain}</span>
                </p>
              )}
              <div className="grid grid-cols-1 gap-2.5">
                {booking.rooms.map((room, i) => (
                  <div key={i} className="flex items-center justify-between rounded-md border border-border px-3.5 py-2.5 text-sm">
                    <span className="font-medium text-foreground">Room {room.roomId?.roomNumber}</span>
                    <SecondaryButton type="button" onClick={() => setTransferringRoom(room)} className="!w-auto px-4">
                      Transfer Room
                    </SecondaryButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isEditing && (
          <div className="flex flex-col gap-1.5 rounded-md border border-border bg-nav-surface px-3.5 py-3 text-sm">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wide text-muted">Payment Summary</p>

            <div className="flex justify-between text-tertiary">
              <span>Room Charges</span>
              <span>₹{booking.pricing.subtotal.toLocaleString("en-IN")}</span>
            </div>
            {/* GST on room rent (SAC 996311) — 5% at/below ₹7,500/night, 18%
                above, decided per room per night (booking.controller.js
                computePricing). Hidden only for the rare booking with no
                taxable rent at all. */}
            {booking.pricing.taxAmount > 0 && (
              <>
                <div className="flex justify-between text-tertiary">
                  <span>CGST</span>
                  <span>₹{(booking.pricing.taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-tertiary">
                  <span>SGST</span>
                  <span>₹{(booking.pricing.taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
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
              <span>₹{booking.pricing.totalAmount.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-tertiary">
              <span>Amount Paid</span>
              <span>₹{amountPaid.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between font-medium text-warning">
              <span>Payment Due</span>
              <span>₹{booking.balanceDue.toLocaleString("en-IN")}</span>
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
          )}

          {!isEditing && booking.status === "cancelled" && booking.cancellationReason && (
            <p className="text-sm text-danger">Cancelled: {booking.cancellationReason}</p>
          )}

          {!isEditing && !cancelling && error && <ErrorMessage message={error} />}

          {!isEditing && (canCancel || canMarkNoShow) && (
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              {!cancelling ? (
                <div className="flex justify-end gap-3">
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
                  <div className="flex justify-end gap-3">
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
        <TransferRoomModal booking={booking} room={transferringRoom} onClose={() => setTransferringRoom(null)} />
      )}
    </>
  )
}
