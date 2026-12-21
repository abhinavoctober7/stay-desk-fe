import { useEffect, useMemo, useState } from "react"
import Card from "../components/Card"
import Dropdown from "../components/Dropdown"
import StatusBadge from "../components/StatusBadge"
import SectionHeading from "../components/SectionHeading"
import { TextInput } from "../components/FormControls"
import ErrorMessage from "../components/ErrorMessage"
import { api } from "../lib/api"
import { useProperty } from "../lib/PropertyContext"

// PRD.md §4.2 Room Status Management. This page itself only does manual
// changes (click a room's dropdown) — the two automatic exceptions (Occupied
// on check-in, Dirty on checkout) happen server-side from the Reservations
// check-in/check-out actions (reservation.controller.js), not from here.
// Tones mirror StatusBadge's housekeeping-status colors.
const STATUS_OPTIONS = [
  { value: "available", label: "Available", dotColor: "bg-success" },
  { value: "occupied", label: "Occupied", dotColor: "bg-info" },
  { value: "dirty", label: "Dirty", dotColor: "bg-danger" },
  { value: "clean", label: "Clean", dotColor: "bg-warning" },
  { value: "maintenance", label: "Maintenance", dotColor: "bg-muted-2" },
]

// Low-opacity background/border tint per status, so a room's card is
// recognizable at a glance, not just its small badge.
const ROOM_CARD_TONES = {
  available: "border-success/30 bg-success/10",
  occupied: "border-info/30 bg-info/10",
  dirty: "border-danger/30 bg-danger/10",
  clean: "border-warning/30 bg-warning/10",
  maintenance: "border-muted/30 bg-muted/10",
}

function RoomCard({ room, onStatusChange }) {
  return (
    <div
      className={`flex h-full flex-col rounded-lg border p-4 transition-colors ${ROOM_CARD_TONES[room.housekeepingStatus] ?? "border-border bg-background"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-foreground">Room {room.roomNumber}</p>
          <p className="truncate text-xs text-muted">{room.roomTypeId?.name ?? "Unknown type"}</p>
        </div>
        <StatusBadge status={room.housekeepingStatus} />
      </div>

      <p className="mt-2 text-xs text-tertiary">
        {room.floor ? `Floor ${room.floor}` : "No floor set"}
        {room.capacity != null ? ` · ${room.capacity} guests` : ""}
      </p>

      <div className="mt-auto pt-3">
        <Dropdown value={room.housekeepingStatus} onChange={(v) => onStatusChange(room._id, v)} options={STATUS_OPTIONS} />
      </div>
    </div>
  )
}

export default function RoomStatus() {
  const { properties, selectedId, loading: propertiesLoading } = useProperty()
  const [rooms, setRooms] = useState([])
  const [loadingRooms, setLoadingRooms] = useState(true)
  const [error, setError] = useState("")

  const [search, setSearch] = useState("")
  const [floorFilter, setFloorFilter] = useState("")
  const [roomTypeFilter, setRoomTypeFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  useEffect(() => {
    if (!selectedId) {
      setRooms([])
      setLoadingRooms(false)
      return
    }
    setLoadingRooms(true)
    setError("")
    api
      .listRooms(selectedId)
      .then(({ rooms }) => setRooms(rooms))
      .catch((err) => setError(err.message))
      .finally(() => setLoadingRooms(false))
  }, [selectedId])

  const floorOptions = useMemo(() => {
    const floors = [...new Set(rooms.map((r) => r.floor).filter(Boolean))].sort()
    return [{ value: "", label: "All Floors" }, ...floors.map((f) => ({ value: f, label: `Floor ${f}` }))]
  }, [rooms])

  const roomTypeOptions = useMemo(() => {
    const seen = new Map()
    for (const room of rooms) {
      if (room.roomTypeId?._id) seen.set(room.roomTypeId._id, room.roomTypeId.name)
    }
    return [{ value: "", label: "All Room Types" }, ...[...seen.entries()].map(([value, label]) => ({ value, label }))]
  }, [rooms])

  const statusFilterOptions = [{ value: "", label: "All Statuses" }, ...STATUS_OPTIONS]

  const filteredRooms = rooms.filter((room) => {
    if (search && !room.roomNumber.toLowerCase().includes(search.trim().toLowerCase())) return false
    if (floorFilter && room.floor !== floorFilter) return false
    if (roomTypeFilter && room.roomTypeId?._id !== roomTypeFilter) return false
    if (statusFilter && room.housekeepingStatus !== statusFilter) return false
    return true
  })

  // Grouped by room type (name, alphabetical) so the board reads as sections
  // ("all Deluxe", then "all Suite", ...) rather than one mixed grid.
  const roomsByType = useMemo(() => {
    const groups = new Map()
    for (const room of filteredRooms) {
      const name = room.roomTypeId?.name ?? "Unknown Type"
      if (!groups.has(name)) groups.set(name, [])
      groups.get(name).push(room)
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [filteredRooms])

  const handleStatusChange = async (roomId, housekeepingStatus) => {
    const previous = rooms
    setRooms((prev) => prev.map((room) => (room._id === roomId ? { ...room, housekeepingStatus } : room)))
    try {
      await api.updateRoomStatus(roomId, housekeepingStatus)
    } catch (err) {
      setRooms(previous) // roll back the optimistic update
      setError(err.message)
    }
  }

  if (propertiesLoading || loadingRooms) return null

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

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <TextInput placeholder="Search room number" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Dropdown value={floorFilter} onChange={setFloorFilter} options={floorOptions} />
        <Dropdown value={roomTypeFilter} onChange={setRoomTypeFilter} options={roomTypeOptions} />
        <Dropdown value={statusFilter} onChange={setStatusFilter} options={statusFilterOptions} />
      </div>

      {rooms.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">No rooms yet — add rooms in Property Settings.</p>
        </Card>
      ) : filteredRooms.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">No rooms match these filters.</p>
        </Card>
      ) : (
        <div className="space-y-8">
          {roomsByType.map(([typeName, roomsOfType]) => (
            <div key={typeName}>
              <SectionHeading
                title={typeName}
                meta={`${roomsOfType.length} room${roomsOfType.length !== 1 ? "s" : ""}`}
                className="mb-3"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {roomsOfType.map((room) => (
                  <RoomCard key={room._id} room={room} onStatusChange={handleStatusChange} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
