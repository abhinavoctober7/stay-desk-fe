import DataTable from "./DataTable"
import PlainIconButton from "./PlainIconButton"
import DueAmount from "./DueAmount"
import { EyeIcon } from "./icons"
import { formatDisplayDate, nightsBetween } from "../lib/date"
import { summarizeRooms } from "../lib/bookingDisplay"

// Guest Check-in/Check-out §In-House — currently checked-in bookings
// (PRD.md §4.5 "display currently checked-in guests"), with a checkout
// (checkOutBooking, "process checkout") action per row. Checkout isn't
// restricted to departure day — an early checkout just needs no other
// action here; changeCheckoutDate remains a reachable backend endpoint,
// just not wired to any UI in this module.
export default function InHouseTable({ bookings, todayIso, onView, onCheckOut }) {
  const columns = [
    {
      key: "guest",
      label: "Guest",
      render: (r) => (
        <>
          <p className="font-medium text-foreground">{r.guestId?.name ?? "Unknown guest"}</p>
          <p className="text-[11px] text-muted">
            {r.guestId?.phone ?? "No phone"} · <span className="font-mono">{r.bookingCode}</span>
          </p>
        </>
      ),
    },
    {
      key: "room",
      label: "Room",
      className: "text-tertiary",
      render: (r) => {
        const { roomLabel, roomNumbers } = summarizeRooms(r.rooms)
        return (
          <>
            {roomNumbers && <span className="font-medium text-foreground">{roomNumbers} · </span>}
            {roomLabel}
          </>
        )
      },
    },
    {
      key: "dates",
      label: "Stay",
      className: "whitespace-nowrap text-tertiary",
      render: (r) => {
        const checkInIso = r.checkInDate?.slice(0, 10)
        const checkOutIso = r.checkOutDate?.slice(0, 10)
        const nights = nightsBetween(checkInIso, checkOutIso)
        const overdue = checkOutIso < todayIso
        const departsToday = checkOutIso === todayIso
        return (
          <>
            {formatDisplayDate(checkInIso)} → {formatDisplayDate(checkOutIso)}
            <span className="text-muted"> · {nights} night{nights !== 1 ? "s" : ""}</span>
            {overdue && (
              <span className="ml-2 rounded-md bg-danger/15 px-1.5 py-0.5 text-[11px] font-medium text-danger">Overdue</span>
            )}
            {departsToday && (
              <span className="ml-2 rounded-md bg-warning/15 px-1.5 py-0.5 text-[11px] font-medium text-warning">
                Departing Today
              </span>
            )}
          </>
        )
      },
    },
    {
      key: "due",
      label: "Due",
      align: "right",
      render: (r) => <DueAmount amount={r.balanceDue} />,
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (r) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <PlainIconButton icon={EyeIcon} label="View booking" onClick={() => onView(r)} />
          <button
            type="button"
            onClick={() => onCheckOut(r)}
            className="shrink-0 rounded-lg bg-accent px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
          >
            Check Out
          </button>
        </div>
      ),
    },
  ]

  return <DataTable columns={columns} rows={bookings} rowKey={(r) => r._id} onRowClick={onView} maxHeight={560} minWidth={880} />
}
