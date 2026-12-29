import DataTable from "./DataTable"
import StatusBadge from "./StatusBadge"
import ActionBadgeButton from "./ActionBadgeButton"
import PlainIconButton from "./PlainIconButton"
import { PencilIcon, EyeIcon, CloseIcon, UserXIcon } from "./icons"
import { formatDisplayDate, nightsBetween, toISODate } from "../lib/date"

// Dense spreadsheet-style list — a deliberately different shape from the
// stacked-card layout it replaces, for scanning many bookings at once
// (PRD.md §4.4 "Search and filter reservations"). One <table> for every
// status tab; sorting/grouping by date is left to the column itself rather
// than a separate heading per day.
export default function ReservationsTable({
  reservations,
  onRowClick,
  onEdit,
  onView,
  onCancel,
  onNoShow,
  onTransferRoom,
}) {
  const todayIso = toISODate(new Date())
  const columns = [
    {
      key: "guest",
      label: "Guest",
      render: (r) => (
        <>
          <p className="font-medium text-foreground">{r.guestId?.name ?? "Unknown guest"}</p>
          <p className="font-mono text-[11px] text-muted">{r.reservationCode}</p>
        </>
      ),
    },
    {
      key: "room",
      label: "Room",
      className: "text-tertiary",
      render: (r) => {
        const roomTypeCounts = new Map()
        for (const room of r.rooms) {
          const name = room.roomTypeId?.name ?? "Room"
          roomTypeCounts.set(name, (roomTypeCounts.get(name) ?? 0) + 1)
        }
        const roomLabel = [...roomTypeCounts.entries()]
          .map(([name, count]) => (count > 1 ? `${name} ×${count}` : name))
          .join(", ")
        const roomNumbers = r.rooms.map((room) => room.roomId?.roomNumber).filter(Boolean).join(", ")
        const nights = nightsBetween(r.checkInDate?.slice(0, 10), r.checkOutDate?.slice(0, 10))
        return (
          <>
            {roomNumbers && <span className="font-medium text-foreground">{roomNumbers} · </span>}
            {roomLabel}
            <span className="text-muted"> · {nights} night{nights !== 1 ? "s" : ""}</span>
          </>
        )
      },
    },
    {
      key: "dates",
      label: "Dates",
      className: "whitespace-nowrap text-tertiary",
      render: (r) => `${formatDisplayDate(r.checkInDate?.slice(0, 10))} → ${formatDisplayDate(r.checkOutDate?.slice(0, 10))}`,
    },
    {
      key: "total",
      label: "Total",
      align: "right",
      className: "font-medium text-foreground",
      render: (r) => `₹${r.pricing.totalAmount.toLocaleString("en-IN")}`,
    },
    {
      key: "due",
      label: "Due",
      align: "right",
      render: (r) => {
        const hasDue = r.balanceDue > 0 && r.status !== "cancelled"
        return <span className={`font-medium ${hasDue ? "text-warning" : "text-muted"}`}>{hasDue ? `₹${r.balanceDue.toLocaleString("en-IN")}` : "—"}</span>
      },
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (r) => {
        const canCancel = r.status === "confirmed"
        const canMarkNoShow = r.status === "confirmed" && r.checkInDate?.slice(0, 10) < todayIso
        const canTransferRoom = r.status === "checked_in" && r.rooms.length === 1
        return (
          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
            {onEdit && r.status === "confirmed" && (
              <PlainIconButton icon={PencilIcon} label="Edit booking" onClick={() => onEdit(r)} />
            )}
            {onView && <PlainIconButton icon={EyeIcon} label="View booking" onClick={() => onView(r)} />}
            {onCancel && canCancel && (
              <ActionBadgeButton
                label="Cancel"
                Icon={CloseIcon}
                tone="danger"
                title="Cancel booking"
                onClick={() => onCancel(r)}
              />
            )}
            {onNoShow && canMarkNoShow && (
              <ActionBadgeButton
                label="No-Show"
                Icon={UserXIcon}
                tone="warning"
                title="Mark no-show"
                onClick={() => onNoShow(r)}
              />
            )}
            {onTransferRoom && canTransferRoom && (
              <ActionBadgeButton
                label="Transfer Room"
                tone="accent"
                title="Transfer room"
                onClick={() => onTransferRoom(r)}
              />
            )}
          </div>
        )
      },
    },
  ]

  return (
    <DataTable columns={columns} rows={reservations} rowKey={(r) => r._id} onRowClick={onRowClick} maxHeight={560} minWidth={820} />
  )
}
