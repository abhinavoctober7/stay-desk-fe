import { useState } from "react"
import { Link, useParams, useLocation } from "react-router-dom"
import Card from "../components/Card"
import StatusBadge from "../components/StatusBadge"
import ErrorMessage from "../components/ErrorMessage"
import SecondaryButton from "../components/SecondaryButton"
import Spinner from "../components/Spinner"
import Skeleton from "../components/Skeleton"
import TransferRoomModal from "../components/TransferRoomModal"
import CreateReservationModal from "../components/CreateReservationModal"
import { TextArea } from "../components/FormControls"
import { ChevronLeftIcon } from "../components/icons"
import {
  useGetReservationQuery,
  useListRoomsQuery,
  useCancelReservationMutation,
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
// booking's balance. Was a modal (ReservationDetailModal); moved to its own
// route so there's room for what's coming next (room transfer, no-show,
// stay extension, ID capture, invoice, split/merge) without cramming a
// dialog. Mutations below all invalidate this reservation's cache tag, so
// the page re-renders with fresh data automatically — no manual refetch
// plumbing needed.
export default function BookingDetail() {
  const { id } = useParams()
  const location = useLocation()
  const { data, isLoading, isError } = useGetReservationQuery(id)
  const reservation = data?.reservation
  // Feeds the embedded Dates/Rooms/Occupancy + Guests + Payment sections
  // below (CreateReservationModal in embedded mode, viewOnly or not
  // depending on `isEditing`) — same full property room list Create/Edit
  // Booking already use.
  const { data: roomsData } = useListRoomsQuery(reservation?.propertyId, { skip: !reservation?.propertyId })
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
  const [cancelReservation, { isLoading: isCancelSubmitting }] = useCancelReservationMutation()
  const [markNoShow, { isLoading: markingNoShow }] = useMarkNoShowMutation()
  const submitting = isCancelSubmitting || markingNoShow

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

  // Cancel is allowed from checked_in too — an explicit override of the
  // usual "once they've arrived, use Check Out instead" rule, so this can
  // erase a real stay's billing/history rather than converting it to a
  // checkout. See reservation.controller.js's cancelReservation.
  const canCancel = ["confirmed", "checked_in"].includes(reservation.status)
  const canMarkNoShow = reservation.status === "confirmed" && reservation.checkInDate.slice(0, 10) < toISODate(new Date())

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

  const charges = reservation.charges ?? []
  const discounts = reservation.discounts ?? []
  const payments = reservation.payments ?? []
  const amountPaid = reservation.advancePaid + payments.reduce((sum, p) => sum + p.amount, 0)
  const roomTransferChain = buildRoomTransferChain(reservation.history)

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
            <div className="flex shrink-0 items-center gap-3">
              <StatusBadge status={reservation.status} />
              {!isEditing && reservation.status === "confirmed" && (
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
          <CreateReservationModal
            reservation={reservation}
            rooms={rooms}
            propertyId={reservation.propertyId}
            viewOnly={!isEditing}
            embedded
            onClose={() => setIsEditing(false)}
            onCreated={() => setIsEditing(false)}
          />

          {!isEditing && reservation.status === "checked_in" && (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Room Status</p>
              {roomTransferChain && (
                <p className="mb-2.5 text-xs text-muted">
                  Transfer history: <span className="font-medium text-foreground">{roomTransferChain}</span>
                </p>
              )}
              <div className="grid grid-cols-1 gap-2.5">
                {reservation.rooms.map((room, i) => (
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
          )}

          {!isEditing && reservation.status === "cancelled" && reservation.cancellationReason && (
            <p className="text-sm text-danger">Cancelled: {reservation.cancellationReason}</p>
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
        <TransferRoomModal reservation={reservation} room={transferringRoom} onClose={() => setTransferringRoom(null)} />
      )}
    </>
  )
}
