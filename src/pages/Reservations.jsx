import { useCallback, useEffect, useMemo, useState } from "react"
import Card from "../components/Card"
import Dropdown from "../components/Dropdown"
import { TextInput } from "../components/FormControls"
import ErrorMessage from "../components/ErrorMessage"
import ReservationRow from "../components/ReservationRow"
import SectionHeading from "../components/SectionHeading"
import CreateReservationModal from "../components/CreateReservationModal"
import ReservationDetailModal from "../components/ReservationDetailModal"
import { api } from "../lib/api"
import { useProperty } from "../lib/PropertyContext"
import { formatGroupHeading } from "../lib/date"

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "confirmed", label: "Confirmed" },
  { value: "checked_in", label: "Checked In" },
  { value: "checked_out", label: "Checked Out" },
  { value: "cancelled", label: "Cancelled" },
]

// PRD.md §4.4 Reservations Management.
export default function Reservations() {
  const { properties, selectedId, loading: propertiesLoading } = useProperty()
  const [reservations, setReservations] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  const [showCreate, setShowCreate] = useState(false)
  const [selectedReservation, setSelectedReservation] = useState(null)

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

  const reload = useCallback(async () => {
    if (!selectedId) {
      setReservations([])
      setRooms([])
      return
    }
    const [reservationsRes, roomsRes] = await Promise.all([
      api.listReservations(selectedId, { status: statusFilter || undefined, search: search || undefined }),
      api.listRooms(selectedId),
    ])
    setReservations(reservationsRes.reservations)
    setRooms(roomsRes.rooms)
  }, [selectedId, statusFilter, search])

  useEffect(() => {
    setLoading(true)
    setError("")
    reload()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [reload])

  if (propertiesLoading || loading) return null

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
          onCreated={() => {
            setShowCreate(false)
            reload()
          }}
        />
      )}

      {selectedReservation && (
        <ReservationDetailModal
          reservation={selectedReservation}
          onClose={() => setSelectedReservation(null)}
          onChanged={(updated) => {
            setSelectedReservation(updated)
            reload()
          }}
        />
      )}
    </>
  )
}
