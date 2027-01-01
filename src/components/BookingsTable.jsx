import DataTable from "./DataTable"
import StatusBadge from "./StatusBadge"
import PlainIconButton from "./PlainIconButton"
import DueAmount from "./DueAmount"
import { PencilIcon, EyeIcon } from "./icons"
import { formatDisplayDate, nightsBetween } from "../lib/date"
import { summarizeRooms } from "../lib/bookingDisplay"

// Dense spreadsheet-style list — a deliberately different shape from the
// stacked-card layout it replaces, for scanning many bookings at once
// (PRD.md §4.4 "Search and filter bookings"). One <table> for every
// status tab; sorting/grouping by date is left to the column itself rather
// than a separate heading per day.
export default function BookingsTable({ bookings, onRowClick, onEdit, onView }) {
  const columns = [
    {
      key: "guest",
      label: "Guest",
      render: (r) => (
        <>
          <p className="font-medium text-foreground">{r.guestId?.name ?? "Unknown guest"}</p>
          <p className="font-mono text-[11px] text-muted">{r.bookingCode}</p>
        </>
      ),
    },
    {
      key: "room",
      label: "Room",
      className: "text-tertiary",
      render: (r) => {
        const { roomLabel, roomNumbers } = summarizeRooms(r.rooms)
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
      render: (r) => <DueAmount amount={r.balanceDue} suppressed={r.status === "cancelled"} />,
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
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          {onEdit && r.status === "confirmed" && (
            <PlainIconButton icon={PencilIcon} label="Edit booking" onClick={() => onEdit(r)} />
          )}
          {onView && <PlainIconButton icon={EyeIcon} label="View booking" onClick={() => onView(r)} />}
        </div>
      ),
    },
  ]

  return (
    <DataTable columns={columns} rows={bookings} rowKey={(r) => r._id} onRowClick={onRowClick} maxHeight={560} minWidth={820} />
  )
}
