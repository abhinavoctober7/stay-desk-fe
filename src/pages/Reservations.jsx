import { useMemo, useState } from "react"
import Card from "../components/Card"
import { TextInput } from "../components/FormControls"
import ErrorMessage from "../components/ErrorMessage"
import ReservationRow from "../components/ReservationRow"
import SectionHeading from "../components/SectionHeading"
import CreateReservationModal from "../components/CreateReservationModal"
import ReservationDetailModal from "../components/ReservationDetailModal"
import Skeleton from "../components/Skeleton"
import { useListReservationsQuery, useListRoomsQuery } from "../store/apiSlice"
import { useProperty } from "../lib/PropertyContext"
import { formatGroupHeading } from "../lib/date"

// Status tabs rather than a dropdown filter — mirrors how front-desk staff
// actually think about a booking list ("who's arriving", "who's in-house",
// "what's done"), not a flat status enum. "History" merges checked_out and
// cancelled since neither needs further action.
const STATUS_TABS = [
  { key: "upcoming", label: "Upcoming", statuses: ["confirmed"] },
  { key: "checked_in", label: "Checked In", statuses: ["checked_in"] },
  { key: "history", label: "History", statuses: ["checked_out", "cancelled"] },
]

function ReservationsSkeleton() {
  return (
    <>
      <div className="mb-4 flex gap-4 border-b border-border">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="mb-2 h-5 w-24" />
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 min-w-[220px] flex-1" />
        <Skeleton className="ml-auto h-10 w-36" />
      </div>
      <div className="flex flex-col gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="mb-3 h-4 w-40" />
            <div className="flex flex-col gap-2.5">
              {Array.from({ length: 3 }).map((_, j) => (
                <Skeleton key={j} className="h-16 w-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

// PRD.md §4.4 Reservations Management.
export default function Reservations() {
  const { properties, selectedId, loading: propertiesLoading } = useProperty()
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState(STATUS_TABS[0].key)

  const [showCreate, setShowCreate] = useState(false)
  const [selectedReservation, setSelectedReservation] = useState(null)
  const [editingReservation, setEditingReservation] = useState(null)
  const [viewingReservation, setViewingReservation] = useState(null)

  // Status filtering happens client-side (below) so every tab's count can be
  // shown at once — the server only needs to apply the search term.
  const {
    data: reservationsData,
    isLoading: loadingReservations,
    isError: reservationsFetchFailed,
  } = useListReservationsQuery({ propertyId: selectedId, search }, { skip: !selectedId })
  const { data: roomsData, isLoading: loadingRooms } = useListRoomsQuery(selectedId, { skip: !selectedId })
  const reservations = reservationsData?.reservations ?? []
  const rooms = roomsData?.rooms ?? []
  const loading = loadingReservations || loadingRooms
  const error = reservationsFetchFailed ? "Couldn't load bookings." : ""

  const tabCounts = useMemo(() => {
    const counts = {}
    for (const tab of STATUS_TABS) counts[tab.key] = reservations.filter((r) => tab.statuses.includes(r.status)).length
    return counts
  }, [reservations])

  const activeStatuses = STATUS_TABS.find((tab) => tab.key === activeTab)?.statuses ?? []
  const visibleReservations = useMemo(
    () => reservations.filter((r) => activeStatuses.includes(r.status)),
    [reservations, activeStatuses]
  )

  // Grouped by check-in date (backend already sorts `reservations` by
  // checkInDate desc) so the list reads as "who's arriving when" rather than
  // a flat, date-repeating table.
  const reservationsByDate = useMemo(() => {
    const groups = new Map()
    for (const reservation of visibleReservations) {
      const dateKey = reservation.checkInDate.slice(0, 10)
      if (!groups.has(dateKey)) groups.set(dateKey, [])
      groups.get(dateKey).push(reservation)
    }
    return [...groups.entries()]
  }, [visibleReservations])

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

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="min-w-[220px] flex-1">
          <TextInput placeholder="Search guest, phone, or booking code" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          disabled={rooms.length === 0}
          className="ml-auto rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          + New Booking
        </button>
      </div>

      {rooms.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">Add rooms in Property Settings before creating bookings.</p>
        </Card>
      ) : visibleReservations.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">No bookings match these filters.</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {reservationsByDate.map(([dateKey, group]) => (
            <div key={dateKey}>
              <SectionHeading
                title={formatGroupHeading(dateKey)}
                meta={`${group.length} arrival${group.length !== 1 ? "s" : ""}`}
                className="mb-3"
              />
              <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
                {group.map((reservation) => (
                  <ReservationRow
                    key={reservation._id}
                    reservation={reservation}
                    showDates={false}
                    onClick={() => setSelectedReservation(reservation)}
                    onEdit={() => setEditingReservation(reservation)}
                    onView={() => setViewingReservation(reservation)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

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
