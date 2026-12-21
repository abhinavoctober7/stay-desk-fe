import { useMemo, useState } from "react"
import Card from "../components/Card"
import Dropdown from "../components/Dropdown"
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

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "confirmed", label: "Confirmed" },
  { value: "checked_in", label: "Checked In" },
  { value: "checked_out", label: "Checked Out" },
  { value: "cancelled", label: "Cancelled" },
]

function ReservationsSkeleton() {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 min-w-[220px] flex-1" />
        <Skeleton className="h-10 w-48" />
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
  const [statusFilter, setStatusFilter] = useState("")

  const [showCreate, setShowCreate] = useState(false)
  const [selectedReservation, setSelectedReservation] = useState(null)

  const {
    data: reservationsData,
    isLoading: loadingReservations,
    isError: reservationsFetchFailed,
  } = useListReservationsQuery(
    { propertyId: selectedId, status: statusFilter, search },
    { skip: !selectedId }
  )
  const { data: roomsData, isLoading: loadingRooms } = useListRoomsQuery(selectedId, { skip: !selectedId })
  const reservations = reservationsData?.reservations ?? []
  const rooms = roomsData?.rooms ?? []
  const loading = loadingReservations || loadingRooms
  const error = reservationsFetchFailed ? "Couldn't load reservations." : ""

  // Grouped by check-in date (backend already sorts `reservations` by
  // checkInDate desc) so the list reads as "who's arriving when" rather than
  // a flat, date-repeating table.
  const reservationsByDate = useMemo(() => {
    const groups = new Map()
    for (const reservation of reservations) {
      const dateKey = reservation.checkInDate.slice(0, 10)
      if (!groups.has(dateKey)) groups.set(dateKey, [])
      groups.get(dateKey).push(reservation)
    }
    return [...groups.entries()]
  }, [reservations])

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

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="min-w-[220px] flex-1">
          <TextInput placeholder="Search guest, phone, or reservation code" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="w-48">
          <Dropdown value={statusFilter} onChange={setStatusFilter} options={STATUS_OPTIONS} />
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          disabled={rooms.length === 0}
          className="ml-auto rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          + New Reservation
        </button>
      </div>

      {rooms.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">Add rooms in Property Settings before creating reservations.</p>
        </Card>
      ) : reservations.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">No reservations match these filters.</p>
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
              <div className="flex flex-col gap-2.5">
                {group.map((reservation) => (
                  <ReservationRow
                    key={reservation._id}
                    reservation={reservation}
                    showDates={false}
                    onClick={() => setSelectedReservation(reservation)}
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

      {selectedReservation && (
        <ReservationDetailModal
          reservation={selectedReservation}
          onClose={() => setSelectedReservation(null)}
          onChanged={(updated) => setSelectedReservation(updated)}
        />
      )}
    </>
  )
}
