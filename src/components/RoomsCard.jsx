import { useEffect, useState } from "react"
import Card from "./Card"
import DataTable from "./DataTable"
import Pagination from "./Pagination"
import DeleteIconButton from "./DeleteIconButton"
import CardAddButton from "./CardAddButton"
import ConfirmDialog from "./ConfirmDialog"
import AddRoomModal from "./AddRoomModal"
import EditRoomModal from "./EditRoomModal"
import Dropdown from "./Dropdown"
import { TextInput } from "./FormControls"
import { EyeIcon } from "./icons"
import { useCrudList } from "../lib/useCrudList"
import { useDeleteRoomMutation, useListRoomsPagedQuery } from "../store/apiSlice"

const ALL_ROOM_TYPES = { value: "", label: "All Room Types" }
const ALL_FLOORS = { value: "", label: "All Floors" }

// Backend pagination — same ?page=1&limit=10-style contract as Bookings.
// `rooms` (the full, unpaginated list passed down from PropertySettings)
// is kept around only for things that need the complete set regardless of
// the current page/search/filter: the Floor dropdown's options and the
// true "are there any rooms at all" check.
const ROOMS_PAGE_SIZE = 10

// Property Settings §6 "Room & room-type management" (PRD.md §4.8,
// SCHEMA.md §8 `rooms`). Requires at least one room type to exist first
// (rooms reference a room type). Housekeeping status isn't editable here —
// that's the Room Status module (PRD.md §4.2), not Property Settings.
// Same card design as RoomTypesCard: adding opens AddRoomModal rather than
// an inline form; the eye icon opens EditRoomModal to edit an existing one.
export default function RoomsCard({ propertyId, rooms, roomTypes, loading, footer }) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingRoom, setEditingRoom] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [search, setSearch] = useState("")
  const [filterRoomTypeId, setFilterRoomTypeId] = useState("")
  const [filterFloor, setFilterFloor] = useState("")
  const [page, setPage] = useState(1)
  const { deletingId, handleDelete } = useCrudList()
  const [deleteRoom] = useDeleteRoomMutation()

  const roomTypeOptions = roomTypes.map((roomType) => ({ value: roomType._id, label: roomType.name }))
  const filterRoomTypeOptions = [ALL_ROOM_TYPES, ...roomTypeOptions]

  const floorOptions = [
    ALL_FLOORS,
    ...Array.from(new Set(rooms.map((r) => r.floor).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((floor) => ({ value: floor, label: `Floor ${floor}` })),
  ]

  // A new search/filter can easily land past the end of a smaller result
  // set — same "tab/search change resets the page" rule as Bookings.
  useEffect(() => {
    setPage(1)
  }, [search, filterRoomTypeId, filterFloor])

  const { data: pagedData, isFetching: loadingPaged } = useListRoomsPagedQuery(
    { propertyId, page, limit: ROOMS_PAGE_SIZE, search, roomTypeId: filterRoomTypeId, floor: filterFloor },
    { skip: !propertyId || rooms.length === 0 }
  )
  const pagedRooms = pagedData?.rooms ?? []
  const totalPages = pagedData?.totalPages ?? 1
  const hasActiveFilters = Boolean(search || filterRoomTypeId || filterFloor)

  if (roomTypes.length === 0) {
    return (
      <Card>
        <p className="text-sm text-muted">Add a room type above before adding rooms.</p>
        {footer && <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">{footer}</div>}
      </Card>
    )
  }

  const title = (
    <div className="flex items-center gap-3">
      {!loading && rooms.length > 0 && (
        <>
          <div className="w-56 font-normal">
            <TextInput
              className="h-10"
              placeholder="Search by room number…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-44 shrink-0 font-normal">
            <Dropdown value={filterRoomTypeId} onChange={setFilterRoomTypeId} options={filterRoomTypeOptions} />
          </div>
          <div className="w-36 shrink-0 font-normal">
            <Dropdown value={filterFloor} onChange={setFilterFloor} options={floorOptions} />
          </div>
        </>
      )}
    </div>
  )

  const actions = (
    <div className="flex items-center gap-3">
      {!loading && rooms.length > 0 && (
        <Pagination page={page} totalPages={totalPages} total={pagedData?.total} onPageChange={setPage} />
      )}
      <CardAddButton onClick={() => setShowAddModal(true)}>+ Add Room</CardAddButton>
    </div>
  )

  return (
    <Card title={title} actions={actions}>
      <div className="flex flex-col gap-3">
        {loading || (loadingPaged && !pagedData) ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : rooms.length === 0 ? (
          <p className="text-sm text-muted">No rooms yet — add one above.</p>
        ) : pagedRooms.length === 0 ? (
          <p className="text-sm text-muted">{hasActiveFilters ? "No rooms match your search." : "No rooms yet — add one above."}</p>
        ) : (
          <DataTable
            rows={pagedRooms}
            rowKey={(room) => room._id}
            columns={[
              { key: "room", label: "Room", className: "font-semibold text-foreground", render: (room) => room.roomNumber },
              {
                key: "type",
                label: "Room Type",
                render: (room) => (
                  <span className="truncate rounded-md border border-accent/40 bg-accent/10 px-2 py-0.5 text-xs font-medium text-foreground">
                    {room.roomTypeId?.name ?? "Unknown type"}
                  </span>
                ),
              },
              {
                key: "floor",
                label: "Floor",
                className: "text-tertiary",
                render: (room) => (room.floor ? `Floor ${room.floor}` : "—"),
              },
              {
                key: "actions",
                label: "Actions",
                align: "right",
                render: (room) => (
                  <div className="flex items-center justify-end gap-0.5">
                    <button
                      type="button"
                      onClick={() => setEditingRoom(room)}
                      aria-label="View / edit room"
                      className="rounded-md p-1.5 text-muted transition hover:bg-foreground/5 hover:text-foreground"
                    >
                      <EyeIcon className="h-4 w-4" />
                    </button>
                    <DeleteIconButton label="Remove room" loading={deletingId === room._id} onClick={() => setPendingDelete(room)} />
                  </div>
                ),
              },
            ]}
          />
        )}

        {footer && <div className="mt-1 flex items-center justify-between gap-3 border-t border-border pt-4">{footer}</div>}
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
