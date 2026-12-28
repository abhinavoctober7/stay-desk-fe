import { useState } from "react"
import Card from "./Card"
import DeleteIconButton from "./DeleteIconButton"
import DashedAddButton from "./DashedAddButton"
import ConfirmDialog from "./ConfirmDialog"
import AddRoomTypeModal from "./AddRoomTypeModal"
import EditRoomTypeModal from "./EditRoomTypeModal"
import { EyeIcon } from "./icons"
import { useCrudList } from "../lib/useCrudList"
import { useDeleteRoomTypeMutation } from "../store/apiSlice"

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
  const { deletingId, handleDelete } = useCrudList()
  const [deleteRoomType] = useDeleteRoomTypeMutation()

  const roomCountByTypeId = rooms.reduce((counts, room) => {
    const typeId = room.roomTypeId?._id ?? room.roomTypeId
    if (typeId) counts[typeId] = (counts[typeId] ?? 0) + 1
    return counts
  }, {})

  return (
    <Card title="Room Types">
      <div className="flex flex-col gap-3">
        {loading ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : roomTypes.length === 0 ? (
          <p className="text-sm text-muted">No room types yet — add one below.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {roomTypes.map((roomType) => (
              <div
                key={roomType._id}
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-nav-surface px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {roomType.name}{" "}
                    <span className="font-bold text-accent">
                      [{roomCountByTypeId[roomType._id] ?? 0} {(roomCountByTypeId[roomType._id] ?? 0) === 1 ? "Room" : "Rooms"}]
                    </span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-tertiary">
                      {roomType.basePrice != null ? `₹${roomType.basePrice}` : "No price set"}
                      {roomType.maxOccupancy != null ? ` · Up to ${roomType.maxOccupancy} guests` : ""}
                      {roomType.maxChildOccupancy != null
                        ? ` + ${roomType.maxChildOccupancy} ${roomType.maxChildOccupancy === 1 ? "child" : "children"}`
                        : ""}
                    </span>
                    {roomType.amenities?.map((amenity) => (
                      <span
                        key={amenity}
                        className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-tertiary"
                      >
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingRoomType(roomType)}
                    aria-label="View / edit room type"
                    className="rounded-md p-1.5 text-muted transition hover:bg-white/5 hover:text-foreground"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </button>
                  <DeleteIconButton
                    label="Remove room type"
                    loading={deletingId === roomType._id}
                    onClick={() => setPendingDelete(roomType)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <DashedAddButton onClick={() => setShowAddModal(true)}>+ Add Room Type</DashedAddButton>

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
