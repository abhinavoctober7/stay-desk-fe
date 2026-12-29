import { useEffect, useState } from "react"
import Card from "./Card"
import DataTable from "./DataTable"
import Pagination from "./Pagination"
import DeleteIconButton from "./DeleteIconButton"
import CardAddButton from "./CardAddButton"
import ConfirmDialog from "./ConfirmDialog"
import AddRoomTypeModal from "./AddRoomTypeModal"
import EditRoomTypeModal from "./EditRoomTypeModal"
import { EyeIcon } from "./icons"
import { useCrudList } from "../lib/useCrudList"
import { useDeleteRoomTypeMutation, useListRoomTypesPagedQuery } from "../store/apiSlice"

// Backend pagination — same ?page=1&limit=10-style contract as Bookings.
// `roomTypes` (the full, unpaginated list passed down from
// PropertySettings) is kept around only for the true "are there any room
// types at all" check and RoomsCard's own filter dropdown options.
const ROOM_TYPES_PAGE_SIZE = 10

// Property Settings §6 "Room & room-type management" (PRD.md §4.8,
// SCHEMA.md §7 `room_types`). Each add/delete hits the API immediately —
// unlike Property Info/Tax/Cancellation, room types are their own
// collection, not a field embedded in the Property document. Adding opens
// AddRoomTypeModal rather than an inline form; the eye icon opens
// EditRoomTypeModal to edit an existing one.
export default function RoomTypesCard({ propertyId, roomTypes, rooms = [], loading, footer }) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingRoomType, setEditingRoomType] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [page, setPage] = useState(1)
  const { deletingId, handleDelete } = useCrudList()
  const [deleteRoomType] = useDeleteRoomTypeMutation()

  const roomCountByTypeId = rooms.reduce((counts, room) => {
    const typeId = room.roomTypeId?._id ?? room.roomTypeId
    if (typeId) counts[typeId] = (counts[typeId] ?? 0) + 1
    return counts
  }, {})

  const { data: pagedData, isFetching: loadingPaged } = useListRoomTypesPagedQuery(
    { propertyId, page, limit: ROOM_TYPES_PAGE_SIZE },
    { skip: !propertyId || roomTypes.length === 0 }
  )
  const pagedRoomTypes = pagedData?.roomTypes ?? []
  const totalPages = pagedData?.totalPages ?? 1
  // Deleting the last room type on a page (or any data change that shrinks
  // the list) can leave `page` pointing past the end — clamp it back.
  useEffect(() => {
    setPage((p) => Math.min(p, totalPages))
  }, [totalPages])

  return (
    <Card
      actions={
        // `ml-auto` since there's no sibling `title` for Card's own
        // `justify-between` to push this against — without it, being the
        // only flex child left it stuck on the left.
        <div className="ml-auto flex items-center gap-3">
          {!loading && roomTypes.length > 0 && (
            <Pagination page={page} totalPages={totalPages} total={pagedData?.total} onPageChange={setPage} />
          )}
          <CardAddButton onClick={() => setShowAddModal(true)}>+ Add Room Type</CardAddButton>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {loading || (loadingPaged && !pagedData) ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : roomTypes.length === 0 ? (
          <p className="text-sm text-muted">No room types yet — add one above.</p>
        ) : (
          <DataTable
            minWidth={640}
            rows={pagedRoomTypes}
            rowKey={(roomType) => roomType._id}
            columns={[
              {
                key: "name",
                label: "Room Type",
                className: "font-semibold text-foreground",
                render: (roomType) => roomType.name,
              },
              {
                key: "price",
                label: "Price / Occupancy",
                className: "text-tertiary",
                render: (roomType) => (
                  <>
                    {roomType.basePrice != null ? `₹${roomType.basePrice}` : "No price set"}
                    {roomType.maxOccupancy != null ? ` · Up to ${roomType.maxOccupancy} guests` : ""}
                    {roomType.maxChildOccupancy != null
                      ? ` + ${roomType.maxChildOccupancy} ${roomType.maxChildOccupancy === 1 ? "child" : "children"}`
                      : ""}
                  </>
                ),
              },
              {
                key: "amenities",
                label: "Amenities",
                render: (roomType) => (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {roomType.amenities?.length > 0 ? (
                      roomType.amenities.map((amenity) => (
                        <span
                          key={amenity}
                          className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-tertiary"
                        >
                          {amenity}
                        </span>
                      ))
                    ) : (
                      <span className="text-tertiary">—</span>
                    )}
                  </div>
                ),
              },
              {
                key: "rooms",
                label: "Rooms",
                align: "right",
                className: "font-bold text-accent",
                render: (roomType) => roomCountByTypeId[roomType._id] ?? 0,
              },
              {
                key: "actions",
                label: "Actions",
                align: "right",
                render: (roomType) => (
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingRoomType(roomType)}
                      aria-label="View / edit room type"
                      className="rounded-md p-1.5 text-muted transition hover:bg-foreground/5 hover:text-foreground"
                    >
                      <EyeIcon className="h-4 w-4" />
                    </button>
                    <DeleteIconButton
                      label="Remove room type"
                      loading={deletingId === roomType._id}
                      onClick={() => setPendingDelete(roomType)}
                    />
                  </div>
                ),
              },
            ]}
          />
        )}

        {footer && <div className="mt-1 flex items-center justify-between gap-3 border-t border-border pt-4">{footer}</div>}
      </div>

      {showAddModal && <AddRoomTypeModal propertyId={propertyId} onClose={() => setShowAddModal(false)} />}

      {editingRoomType && <EditRoomTypeModal roomType={editingRoomType} onClose={() => setEditingRoomType(null)} />}

      {pendingDelete && (
        <ConfirmDialog
          title="Remove room type?"
          message={`Remove "${pendingDelete.name}"? This can't be undone.`}
          confirmLabel="Remove"
          loading={deletingId === pendingDelete._id}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() =>
            handleDelete(pendingDelete._id, () => deleteRoomType(pendingDelete._id).unwrap()).finally(() =>
              setPendingDelete(null)
            )
          }
        />
      )}
    </Card>
  )
}
