import { useEffect, useState } from "react"
import Card from "../components/Card"
import CardAddButton from "../components/CardAddButton"
import Pagination from "../components/Pagination"
import { TextInput } from "../components/FormControls"
import ErrorMessage from "../components/ErrorMessage"
import ReservationsTable from "../components/ReservationsTable"
import CreateReservationModal from "../components/CreateReservationModal"
import ReservationDetailModal from "../components/ReservationDetailModal"
import Skeleton from "../components/Skeleton"
import { useListReservationsQuery, useListRoomsQuery } from "../store/apiSlice"
import { useProperty } from "../lib/PropertyContext"

// Rows per backend page — same contract on every paginated list endpoint
// (?page=1&limit=100-style), chosen per list based on how dense its rows
// are. Bookings rows are tall, so a smaller page reads better on one screen.
const PAGE_SIZE = 20

// Status tabs rather than a dropdown filter — mirrors how front-desk staff
// actually think about a booking list ("who's arriving", "who's in-house",
// "what's done"), not a flat status enum. "History" merges checked_out and
// cancelled since neither needs further action. "All" is every status at
// once, for when staff just want the full list rather than one slice of it.
const STATUS_TABS = [
  { key: "all", label: "All", statuses: ["confirmed", "checked_in", "checked_out", "cancelled"] },
  { key: "upcoming", label: "Upcoming", statuses: ["confirmed"] },
  { key: "checked_in", label: "Checked In", statuses: ["checked_in"] },
  { key: "history", label: "History", statuses: ["checked_out", "cancelled"] },
]

function ReservationsSkeleton() {
  return (
    <>
      <div className="mb-4 flex gap-4 border-b border-border">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="mb-2 h-5 w-24" />
        ))}
      </div>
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
  const { properties, selectedId, loading: propertiesLoading } = useProperty()
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("upcoming")
  const [page, setPage] = useState(1)

  const [showCreate, setShowCreate] = useState(false)
  const [selectedReservation, setSelectedReservation] = useState(null)
  const [editingReservation, setEditingReservation] = useState(null)
  const [viewingReservation, setViewingReservation] = useState(null)

  // Changing tab or search invalidates whatever page you were on — e.g.
  // page 3 of "All" is probably out of range for "Checked In".
  useEffect(() => {
    setPage(1)
  }, [activeTab, search])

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
    { propertyId: selectedId, status: activeStatuses.join(","), search, page, limit: PAGE_SIZE },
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

      <div className="mb-4 flex gap-4 border-b border-border">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-1 py-2 text-sm font-medium transition ${
              activeTab === tab.key
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
            <span className="text-xs text-muted">({tabCounts[tab.key] ?? 0})</span>
          </button>
        ))}
      </div>

      <Card
        title="Bookings"
        actions={
          <div className="flex items-center gap-2">
            <div className="w-72">
              <TextInput
                className="h-10"
                placeholder="Search guest, phone, or booking code"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {activeTab === "all" && (
              <CardAddButton onClick={() => setShowCreate(true)} disabled={rooms.length === 0}>
                + New Booking
              </CardAddButton>
            )}
          </div>
        }
      >
        {rooms.length === 0 ? (
          <p className="text-sm text-muted">Add rooms in Property Settings before creating bookings.</p>
        ) : reservations.length === 0 ? (
          <p className="text-sm text-muted">No bookings match these filters.</p>
        ) : (
          <div className="flex flex-col gap-3">
            <Pagination
              page={reservationsData.page}
              totalPages={reservationsData.totalPages}
              onPageChange={setPage}
            />
            <ReservationsTable
              reservations={reservations}
              onRowClick={setSelectedReservation}
              onEdit={setEditingReservation}
              onView={setViewingReservation}
            />
          </div>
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

      {selectedReservation && (
        <ReservationDetailModal
          reservation={selectedReservation}
          onClose={() => setSelectedReservation(null)}
          onChanged={(updated) => setSelectedReservation(updated)}
        />
      )}

      {viewingReservation && (
        <CreateReservationModal
          propertyId={selectedId}
          rooms={rooms}
          reservation={viewingReservation}
          viewOnly
          onClose={() => setViewingReservation(null)}
          onCreated={() => setViewingReservation(null)}
        />
      )}
    </>
  )
}
