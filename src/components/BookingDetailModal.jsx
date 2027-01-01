import Modal from "./Modal"
import StatusBadge from "./StatusBadge"
import PaymentSummary from "./PaymentSummary"
import CreateBookingModal from "./CreateBookingModal"
import Skeleton from "./Skeleton"
import ErrorMessage from "./ErrorMessage"
import { useGetBookingQuery, useListRoomsQuery } from "../store/apiSlice"

// Read-only booking inspection for Check-In/Check-Out — same Dates/Rooms/
// Guests + Payment Summary Booking Detail shows, surfaced in-module instead
// of navigating to /bookings/:id. Edit/Cancel/Transfer Room stay out: those
// are Bookings-module lifecycle actions, not relevant to "look up this
// guest's stay before checking them in or out."
export default function BookingDetailModal({ bookingId, onClose }) {
  const { data, isLoading, isError } = useGetBookingQuery(bookingId)
  const booking = data?.booking
  const { data: roomsData } = useListRoomsQuery(booking?.propertyId, { skip: !booking?.propertyId })
  const rooms = roomsData?.rooms ?? []

  return (
    <Modal title={booking?.bookingCode ?? "Booking"} onClose={onClose}>
      {isLoading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : isError || !booking ? (
        <ErrorMessage message="Couldn't load this booking." />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-base font-semibold text-foreground">{booking.guestId?.name}</p>
              <p className="text-sm text-muted">
                {[booking.guestId?.phone, booking.guestId?.email].filter(Boolean).join(" · ") || "No contact details"}
              </p>
            </div>
            <StatusBadge status={booking.status} />
          </div>

          <CreateBookingModal
            booking={booking}
            rooms={rooms}
            propertyId={booking.propertyId}
            viewOnly
            embedded
            onClose={() => {}}
            onCreated={() => {}}
          />

          <PaymentSummary booking={booking} />

          {booking.status === "cancelled" && booking.cancellationReason && (
            <p className="text-sm text-danger">Cancelled: {booking.cancellationReason}</p>
          )}
        </div>
      )}
    </Modal>
  )
}
