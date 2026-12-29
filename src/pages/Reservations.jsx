import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import Card from "../components/Card"
import CardAddButton from "../components/CardAddButton"
import Pagination from "../components/Pagination"
import Dropdown from "../components/Dropdown"
import DateRangePicker from "../components/DateRangePicker"
import { TextInput } from "../components/FormControls"
import ErrorMessage from "../components/ErrorMessage"
import ReservationsTable from "../components/ReservationsTable"
import CreateReservationModal from "../components/CreateReservationModal"
import ConfirmDialog from "../components/ConfirmDialog"
import TransferRoomModal from "../components/TransferRoomModal"
import Skeleton from "../components/Skeleton"
import {
  useListReservationsQuery,
  useListRoomsQuery,
  useCancelReservationMutation,
  useMarkNoShowMutation,
} from "../store/apiSlice"
import { useProperty } from "../lib/PropertyContext"

// Rows per backend page — same contract on every paginated list endpoint
// (?page=1&limit=100-style), chosen per list based on how dense its rows
// are. Bookings rows are tall, so a smaller page reads better on one screen.
const PAGE_SIZE = 20

// Status filter — front-desk staff think in terms of "who's arriving",
// "who's in-house", "what's done" rather than a flat status enum. "History"
// still merges checked_out, cancelled, and no_show as a combined view, but
// each of those three also gets its own tab — a front-desk clerk asking
// "which bookings did we cancel?" shouldn't have to eyeball a mixed list
// for it. "All" is every status at once, for when staff just want the full
// list.
const STATUS_TABS = [
  { key: "all", label: "All", statuses: ["confirmed", "checked_in", "checked_out", "cancelled", "no_show"] },
  { key: "upcoming", label: "Upcoming", statuses: ["confirmed"] },
  { key: "checked_in", label: "Checked In", statuses: ["checked_in"] },
  { key: "checked_out", label: "Checked Out", statuses: ["checked_out"] },
  { key: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { key: "no_show", label: "No-Show", statuses: ["no_show"] },
  { key: "history", label: "History", statuses: ["checked_out", "cancelled", "no_show"] },
]

function ReservationsSkeleton() {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 min-w-[220px] flex-1" />
        <Skeleton className="ml-auto h-10 w-36" />
      </div>
      <div className="overflow-hidden rounded-lg border border-border">
        <Skeleton className="h-10 w-full rounded-none" />
        <div className="flex flex-col gap-px bg-border">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-none" />
          ))}
        </div>
      </div>
    </>
  )
}

// PRD.md §4.4 Reservations Management.
export default function Reservations() {
  const navigate = useNavigate()
  const { properties, selectedId, loading: propertiesLoading } = useProperty()
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [page, setPage] = useState(1)

  const [showCreate, setShowCreate] = useState(false)
  const [editingReservation, setEditingReservation] = useState(null)
  const [cancellingReservation, setCancellingReservation] = useState(null)
  const [noShowReservation, setNoShowReservation] = useState(null)
  const [transferringReservation, setTransferringReservation] = useState(null)

  const [cancelReservation, { isLoading: cancelling }] = useCancelReservationMutation()
  const [markNoShow, { isLoading: markingNoShow }] = useMarkNoShowMutation()

  // Both mutations' errors already surface via the global toast middleware
  // (store/toastMiddleware.js) — no local error state needed, the dialog
  // just stays open on failure so the user can retry.
  const handleConfirmCancel = async () => {
    try {
      await cancelReservation({ id: cancellingReservation._id, reason: null }).unwrap()
      setCancellingReservation(null)
    } catch {
      // toasted globally
    }
  }

  const handleConfirmNoShow = async () => {
    try {
      await markNoShow(noShowReservation._id).unwrap()
      setNoShowReservation(null)
    } catch {
      // toasted globally
    }
  }

  // Changing tab/search/date range invalidates whatever page you were on —
  // e.g. page 3 of "All" is probably out of range once a date filter narrows
  // the results.
  useEffect(() => {
    setPage(1)
  }, [activeTab, search, fromDate, toDate])

  const activeStatuses = STATUS_TABS.find((tab) => tab.key === activeTab)?.statuses ?? []

  // True backend pagination — the server only ever sends this one page's
  // worth of rows (?page=1&limit=20), re-fetched on every tab/search/page
  // change. `statusCounts` comes back from the same request (computed over
  // every status at once, server-side) so every tab's badge count is
  // accurate without fetching all of them.
  const {
    data: reservationsData,
    isLoading: loadingReservations,
    isError: reservationsFetchFailed,
  } = useListReservationsQuery(
    { propertyId: selectedId, status: activeStatuses.join(","), search, from: fromDate, to: toDate, page, limit: PAGE_SIZE },
    { skip: !selectedId }
  )
  const { data: roomsData, isLoading: loadingRooms } = useListRoomsQuery(selectedId, { skip: !selectedId })
  const reservations = reservationsData?.reservations ?? []
  const rooms = roomsData?.rooms ?? []
  const loading = loadingReservations || loadingRooms
  const error = reservationsFetchFailed ? "Couldn't load bookings." : ""

  const statusCounts = reservationsData?.statusCounts ?? {}
  const tabCounts = Object.fromEntries(
    STATUS_TABS.map((tab) => [tab.key, tab.statuses.reduce((sum, s) => sum + (statusCounts[s] ?? 0), 0)])
  )

  if (propertiesLoading || loading) return <ReservationsSkeleton />

  if (properties.length === 0) {
    return (
      <Card>
        <p className="text-sm text-muted">Create a property first in Property Settings.</p>
      </Card>
    )
  }

  return (
    <>
      {error && (
        <div className="mb-4">
          <ErrorMessage message={error} />
        </div>
      )}

      <Card
        title={
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-56 font-normal">
              <TextInput
                className="h-10"
                placeholder="Search bookings…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="w-40 shrink-0 font-normal">
              <Dropdown
                value={activeTab}
                onChange={setActiveTab}
                options={STATUS_TABS.map((tab) => ({ value: tab.key, label: `${tab.label} (${tabCounts[tab.key] ?? 0})` }))}
              />
            </div>
            <div className="w-72 shrink-0 font-normal">
              <DateRangePicker
                from={fromDate}
                to={toDate}
                onChange={({ from, to }) => {
                  setFromDate(from)
                  setToDate(to)
                }}
              />
            </div>
          </div>
        }
        actions={
          <div className="flex items-center gap-3">
            <Pagination
              page={reservationsData.page}
              totalPages={reservationsData.totalPages}
              total={reservationsData.total}
              onPageChange={setPage}
            />
            <CardAddButton onClick={() => setShowCreate(true)} disabled={rooms.length === 0}>
              + New Booking
            </CardAddButton>
          </div>
        }
      >
        {rooms.length === 0 ? (
          <p className="text-sm text-muted">Add rooms in Property Settings before creating bookings.</p>
        ) : reservations.length === 0 ? (
          <p className="text-sm text-muted">No bookings match these filters.</p>
        ) : (
          <ReservationsTable
            reservations={reservations}
            onRowClick={(r) => navigate(`/reservations/${r._id}`)}
            onEdit={setEditingReservation}
            onView={(r) => navigate(`/reservations/${r._id}`)}
            onCancel={setCancellingReservation}
            onNoShow={setNoShowReservation}
            onTransferRoom={setTransferringReservation}
          />
        )}
      </Card>

      {showCreate && (
        <CreateReservationModal
          propertyId={selectedId}
          rooms={rooms}
          onClose={() => setShowCreate(false)}
          onCreated={() => setShowCreate(false)}
        />
      )}

      {editingReservation && (
        <CreateReservationModal
          propertyId={selectedId}
          rooms={rooms}
          reservation={editingReservation}
          onClose={() => setEditingReservation(null)}
          onCreated={() => setEditingReservation(null)}
        />
      )}

      {cancellingReservation && (
        <ConfirmDialog
          title="Cancel booking?"
          message={`Cancel ${cancellingReservation.reservationCode} for ${cancellingReservation.guestId?.name ?? "this guest"}? This can't be undone.`}
          confirmLabel="Cancel Booking"
          loading={cancelling}
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancellingReservation(null)}
        />
      )}

      {noShowReservation && (
        <ConfirmDialog
          title="Mark as no-show?"
          message={`Mark ${noShowReservation.reservationCode} for ${noShowReservation.guestId?.name ?? "this guest"} as a no-show?`}
          confirmLabel="Mark No-Show"
          danger={false}
          loading={markingNoShow}
          onConfirm={handleConfirmNoShow}
          onCancel={() => setNoShowReservation(null)}
        />
      )}

      {transferringReservation && (
        <TransferRoomModal
          reservation={transferringReservation}
          room={transferringReservation.rooms[0]}
          onClose={() => setTransferringReservation(null)}
        />
      )}
    </>
  )
}
