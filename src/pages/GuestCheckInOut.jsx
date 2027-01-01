import { useMemo, useState } from "react"
import Card from "../components/Card"
import SegmentedTabs from "../components/SegmentedTabs"
import ArrivalsTable from "../components/ArrivalsTable"
import InHouseTable from "../components/InHouseTable"
import BookingDetailModal from "../components/BookingDetailModal"
import CancelBookingModal from "../components/CancelBookingModal"
import CheckOutModal from "../components/CheckOutModal"
import ConfirmDialog from "../components/ConfirmDialog"
import ErrorMessage from "../components/ErrorMessage"
import Skeleton from "../components/Skeleton"
import { TextInput } from "../components/FormControls"
import {
  useListBookingsQuery,
  useGetPropertyQuery,
  useCheckInBookingMutation,
  useMarkNoShowMutation,
} from "../store/apiSlice"
import { useProperty } from "../lib/PropertyContext"
import { toISODate, formatDisplayDate, nightsBetween } from "../lib/date"
import { summarizeRooms } from "../lib/bookingDisplay"

// Front-desk-scale lists (bounded by room count), fetched in full rather
// than paginated — same reasoning Room Status uses for its full room list.
const LIST_LIMIT = 200

function matchesSearch(booking, term) {
  if (!term) return true
  const haystack = [
    booking.guestId?.name,
    booking.guestId?.phone,
    booking.bookingCode,
    ...booking.rooms.map((r) => r.roomId?.roomNumber),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
  return haystack.includes(term.trim().toLowerCase())
}

function GuestCheckInOutSkeleton() {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="ml-auto h-10 w-56" />
      </div>
      <div className="overflow-hidden rounded-lg border border-border">
        <Skeleton className="h-10 w-full rounded-none" />
        <div className="flex flex-col gap-px bg-border">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-none" />
          ))}
        </div>
      </div>
    </>
  )
}

// PRD.md §4.5 Guest Check-in / Check-out. The dedicated home for the
// check-in/check-out actions Bookings.md §3.2 deliberately removed from the
// Bookings module — their backend endpoints (checkInBooking/checkOutBooking/
// changeCheckoutDate) already existed, reserved for this page. Room
// assignment and guest-ID capture stay out of scope here: rooms are already
// assigned at booking creation (Bookings module), and ID capture was built
// and explicitly removed per Bookings.md §3.2 — this page is the "guest has
// arrived / guest is leaving" action surface, not a second booking form.
export default function GuestCheckInOut() {
  const { properties, selectedId, loading: propertiesLoading } = useProperty()
  const [activeTab, setActiveTab] = useState("arrivals")
  const [search, setSearch] = useState("")
  const [checkingIn, setCheckingIn] = useState(null)
  const [checkingOut, setCheckingOut] = useState(null)
  const [viewingBookingId, setViewingBookingId] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [markingNoShow, setMarkingNoShow] = useState(null)

  const todayIso = toISODate(new Date())

  // Gates Arrivals' Check In/No Show split to the property's own published
  // check-in/checkout times (ArrivalsTable) — not shown as page copy
  // anywhere, purely a functional read.
  const { data: propertyData } = useGetPropertyQuery(selectedId, { skip: !selectedId })
  const checkInTime = propertyData?.property?.checkInTime
  const checkOutTime = propertyData?.property?.checkOutTime

  // Arrivals: confirmed bookings whose check-in date has arrived or already
  // passed — `to: todayIso` with no `from` makes listBookings' overlap
  // filter resolve to exactly `checkInDate <= today` (booking.controller.js
  // listBookings), which is "today's expected arrivals" plus anyone
  // overdue who hasn't been checked in yet.
  const {
    data: arrivalsData,
    isLoading: loadingArrivals,
    isError: arrivalsFetchFailed,
  } = useListBookingsQuery(
    { propertyId: selectedId, status: "confirmed", to: todayIso, limit: LIST_LIMIT },
    { skip: !selectedId }
  )
  // In-House: every currently checked-in booking, regardless of departure
  // date — checkout isn't restricted to the scheduled day.
  const {
    data: inHouseData,
    isLoading: loadingInHouse,
    isError: inHouseFetchFailed,
  } = useListBookingsQuery({ propertyId: selectedId, status: "checked_in", limit: LIST_LIMIT }, { skip: !selectedId })

  const [checkInBooking, { isLoading: checkInSubmitting }] = useCheckInBookingMutation()
  const [markNoShow, { isLoading: noShowSubmitting }] = useMarkNoShowMutation()

  const arrivals = useMemo(() => {
    const list = arrivalsData?.bookings ?? []
    // Latest check-in date first — today's arrivals lead, oldest overdue
    // ones trail at the bottom, not the other way around.
    return list.filter((b) => matchesSearch(b, search)).sort((a, b) => b.checkInDate.localeCompare(a.checkInDate))
  }, [arrivalsData, search])

  const inHouse = useMemo(() => {
    const list = inHouseData?.bookings ?? []
    return list.filter((b) => matchesSearch(b, search)).sort((a, b) => a.checkOutDate.localeCompare(b.checkOutDate))
  }, [inHouseData, search])

  const loading = loadingArrivals || loadingInHouse
  const fetchFailed = arrivalsFetchFailed || inHouseFetchFailed

  if (propertiesLoading || loading) return <GuestCheckInOutSkeleton />

  if (properties.length === 0) {
    return (
      <Card>
        <p className="text-sm text-muted">Create a property first in Property Settings.</p>
      </Card>
    )
  }

  // Dialogs close regardless of outcome — a rejection already surfaces via
  // the global toast middleware (store/toastMiddleware.js), same
  // "no per-component error plumbing" pattern useCrudList's delete flow uses.
  const handleCheckIn = async () => {
    const booking = checkingIn
    try {
      await checkInBooking(booking._id).unwrap()
    } catch {
      // handled by toastMiddleware
    } finally {
      setCheckingIn(null)
    }
  }

  const handleMarkNoShow = async () => {
    const booking = markingNoShow
    try {
      await markNoShow(booking._id).unwrap()
    } catch {
      // handled by toastMiddleware
    } finally {
      setMarkingNoShow(null)
    }
  }

  return (
    <>
      {fetchFailed && (
        <div className="mb-4">
          <ErrorMessage message="Couldn't load bookings." />
        </div>
      )}

      <Card
        title={
          <div className="w-56 font-normal">
            <TextInput
              className="h-10"
              placeholder="Search guest, phone, room…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        }
        actions={
          <SegmentedTabs
            value={activeTab}
            onChange={setActiveTab}
            tabs={[
              { value: "arrivals", label: `Arrivals (${arrivals.length})` },
              { value: "in_house", label: `In-House (${inHouse.length})` },
            ]}
          />
        }
      >
        {activeTab === "arrivals" ? (
          arrivals.length === 0 ? (
            <p className="text-sm text-muted">
              {search ? "No arrivals match this search." : "No one is expected to arrive — everyone due has already checked in."}
            </p>
          ) : (
            <ArrivalsTable
              bookings={arrivals}
              todayIso={todayIso}
              checkInTime={checkInTime}
              checkOutTime={checkOutTime}
              onView={(r) => setViewingBookingId(r._id)}
              onCheckIn={setCheckingIn}
              onCancel={setCancelling}
              onNoShow={setMarkingNoShow}
            />
          )
        ) : inHouse.length === 0 ? (
          <p className="text-sm text-muted">{search ? "No in-house guests match this search." : "No guests currently checked in."}</p>
        ) : (
          <InHouseTable
            bookings={inHouse}
            todayIso={todayIso}
            onView={(r) => setViewingBookingId(r._id)}
            onCheckOut={setCheckingOut}
          />
        )}
      </Card>

      {viewingBookingId && (
        <BookingDetailModal bookingId={viewingBookingId} onClose={() => setViewingBookingId(null)} />
      )}

      {checkingIn && (
        <ConfirmDialog
          title="Check In Guest"
          message={`Check in ${checkingIn.guestId?.name ?? "this guest"} (${checkingIn.guestId?.phone ?? "no phone on file"}) into Room ${
            summarizeRooms(checkingIn.rooms).roomNumbers || "—"
          }. ${formatDisplayDate(checkingIn.checkInDate.slice(0, 10))} → ${formatDisplayDate(
            checkingIn.checkOutDate.slice(0, 10)
          )} (${nightsBetween(checkingIn.checkInDate.slice(0, 10), checkingIn.checkOutDate.slice(0, 10))} nights).`}
          confirmLabel="Check In"
          danger={false}
          loading={checkInSubmitting}
          onConfirm={handleCheckIn}
          onCancel={() => setCheckingIn(null)}
          maxWidth="max-w-md"
        />
      )}

      {checkingOut && <CheckOutModal bookingId={checkingOut._id} onClose={() => setCheckingOut(null)} />}

      {cancelling && <CancelBookingModal booking={cancelling} onClose={() => setCancelling(null)} />}

      {markingNoShow && (
        <ConfirmDialog
          title="Mark No-Show"
          message={`Mark ${markingNoShow.guestId?.name ?? "this guest"}'s booking (${markingNoShow.bookingCode}) as a no-show? This frees up Room ${
            summarizeRooms(markingNoShow.rooms).roomNumbers || "—"
          } and can't be undone.`}
          confirmLabel="Mark No-Show"
          loading={noShowSubmitting}
          onConfirm={handleMarkNoShow}
          onCancel={() => setMarkingNoShow(null)}
          maxWidth="max-w-md"
        />
      )}
    </>
  )
}
