import { useMemo, useState } from "react"
import Card from "./Card"
import ErrorMessage from "./ErrorMessage"
import DeleteIconButton from "./DeleteIconButton"
import DashedAddButton from "./DashedAddButton"
import ConfirmDialog from "./ConfirmDialog"
import AddRoomModal from "./AddRoomModal"
import EditRoomModal from "./EditRoomModal"
import Dropdown from "./Dropdown"
import { TextInput } from "./FormControls"
import { EyeIcon } from "./icons"
import { useCrudList } from "../lib/useCrudList"
import { useDeleteRoomMutation } from "../store/apiSlice"

const ALL_ROOM_TYPES = { value: "", label: "All Room Types" }
const ALL_FLOORS = { value: "", label: "All Floors" }

// Property Settings §6 "Room & room-type management" (PRD.md §4.8,
// SCHEMA.md §8 `rooms`). Requires at least one room type to exist first
// (rooms reference a room type). Housekeeping status isn't editable here —
// that's the Room Status module (PRD.md §4.2), not Property Settings.
// Same card design as RoomTypesCard: adding opens AddRoomModal rather than
// an inline form; the eye icon opens EditRoomModal to edit an existing one.
export default function RoomsCard({ propertyId, rooms, roomTypes, loading }) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingRoom, setEditingRoom] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [search, setSearch] = useState("")
  const [filterRoomTypeId, setFilterRoomTypeId] = useState("")
  const [filterFloor, setFilterFloor] = useState("")
  const { rowError, deletingId, handleDelete } = useCrudList()
  const [deleteRoom] = useDeleteRoomMutation()

  const roomTypeOptions = roomTypes.map((roomType) => ({ value: roomType._id, label: roomType.name }))
  const filterRoomTypeOptions = [ALL_ROOM_TYPES, ...roomTypeOptions]

  const floorOptions = [
    ALL_FLOORS,
    ...Array.from(new Set(rooms.map((r) => r.floor).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((floor) => ({ value: floor, label: `Floor ${floor}` })),
  ]

  const filteredRooms = useMemo(() => {
    const query = search.trim().toLowerCase()
    return rooms.filter((room) => {
      if (query && !room.roomNumber.toLowerCase().includes(query)) return false
      if (filterRoomTypeId && room.roomTypeId?._id !== filterRoomTypeId) return false
      if (filterFloor && room.floor !== filterFloor) return false
      return true
    })
  }, [rooms, search, filterRoomTypeId, filterFloor])

  if (roomTypes.length === 0) {
    return (
      <Card title="Rooms">
        <p className="text-sm text-muted">Add a room type above before adding rooms.</p>
      </Card>
    )
  }

  const filters = !loading && rooms.length > 0 && (
    <div className="flex gap-2">
      <div className="w-64">
        <TextInput className="h-10" placeholder="Search by room number…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="w-52 shrink-0">
        <Dropdown value={filterRoomTypeId} onChange={setFilterRoomTypeId} options={filterRoomTypeOptions} />
      </div>
      <div className="w-44 shrink-0">
        <Dropdown value={filterFloor} onChange={setFilterFloor} options={floorOptions} />
      </div>
    </div>
  )

  return (
    <Card title="Rooms" actions={filters}>
      <div className="flex flex-col gap-3">
        {loading ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : rooms.length === 0 ? (
          <p className="text-sm text-muted">No rooms yet — add one below.</p>
        ) : filteredRooms.length === 0 ? (
          <p className="text-sm text-muted">No rooms match your search.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredRooms.map((room) => (
              <div
                key={room._id}
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-nav-surface px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{room.roomNumber}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-accent/40 bg-accent/10 px-2 py-0.5 text-xs font-medium text-foreground">
                      {room.roomTypeId?.name ?? "Unknown type"}
                    </span>
                    {room.floor && (
                      <span className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium text-tertiary">
                        Floor {room.floor}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingRoom(room)}
                    aria-label="View / edit room"
                    className="rounded-md p-1.5 text-muted transition hover:bg-white/5 hover:text-foreground"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </button>
                  <DeleteIconButton
                    label="Remove room"
                    loading={deletingId === room._id}
                    onClick={() => setPendingDelete(room)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {rowError && <ErrorMessage message={rowError} />}

        <DashedAddButton onClick={() => setShowAddModal(true)}>+ Add Room</DashedAddButton>
      </div>

      {showAddModal && (
        <AddRoomModal propertyId={propertyId} roomTypeOptions={roomTypeOptions} onClose={() => setShowAddModal(false)} />
      )}

      {editingRoom && (
        <EditRoomModal room={editingRoom} roomTypeOptions={roomTypeOptions} onClose={() => setEditingRoom(null)} />
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Remove room?"
          message={`Remove "Room ${pendingDelete.roomNumber}"? This can't be undone.`}
          confirmLabel="Remove"
          loading={deletingId === pendingDelete._id}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() =>
            handleDelete(pendingDelete._id, () => deleteRoom(pendingDelete._id).unwrap()).finally(() => setPendingDelete(null))
          }
        />
      )}
    </Card>
  )
}
