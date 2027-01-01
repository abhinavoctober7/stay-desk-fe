import DataTable from "./DataTable"
import PlainIconButton from "./PlainIconButton"
import DueAmount from "./DueAmount"
import { EyeIcon } from "./icons"
import { formatDisplayDate, nightsBetween } from "../lib/date"
import { formatTime12h, currentTimeHHMM } from "../lib/time"
import { summarizeRooms, isPastArrivalWindow } from "../lib/bookingDisplay"

// Guest Check-in/Check-out §Arrivals — confirmed bookings whose check-in
// date has arrived or already passed (PRD.md §4.5 "today's expected
// arrivals"), one row per booking with a single Check In action. Room
// assignment already happened at booking creation (Bookings module) — this
// is purely "the guest has arrived, mark it" per PRD.md §4.5's "record
// actual check-in date and time" (the exact timestamp is stamped
// server-side by checkInBooking, not entered here).
//
// `checkInTime` (property.checkInTime, "HH:MM") gates today's arrivals —
// front desk shouldn't check someone in before the property's own published
// check-in time. Overdue arrivals (checkInDate already in the past) skip the
// gate entirely: once a day has fully passed there's no reason to keep
// blocking a late guest, so Check In just stays available until they show up.
//
// `checkOutTime` bounds the other end: once a booking is past its arrival
// window (isPastArrivalWindow — the day after check-in, past that day's
// checkout time), Check In is replaced with No Show — by that point the
// guest is past "running late" and into "didn't show up."
//
// Three-tier status, shared by the Status column and the Actions column so
// they can't disagree with each other: "Today" (checkInDate is today),
// "Overdue" (checkInDate has passed but still within the arrival window —
// Check In still works), "No-Show Due" (past the window — Check In is
// replaced with No Show).
function arrivalState(checkInIso, todayIso, checkOutTime) {
  if (isPastArrivalWindow(checkInIso, todayIso, checkOutTime)) return "no_show_due"
  if (checkInIso < todayIso) return "overdue"
  return "today"
}

const STATUS_TONES = {
  today: "bg-info/12 text-info",
  overdue: "bg-warning/15 text-warning",
  no_show_due: "bg-danger/15 text-danger",
}
const STATUS_LABELS = {
  today: "Today",
  overdue: "Overdue",
  no_show_due: "No-Show Due",
}

export default function ArrivalsTable({ bookings, todayIso, checkInTime, checkOutTime, onView, onCheckIn, onCancel, onNoShow }) {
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
        return (
          <>
            {formatDisplayDate(checkInIso)} → {formatDisplayDate(checkOutIso)}
            <span className="text-muted"> · {nights} night{nights !== 1 ? "s" : ""}</span>
          </>
        )
      },
    },
    {
      key: "status",
      label: "Status",
      render: (r) => {
        const state = arrivalState(r.checkInDate?.slice(0, 10), todayIso, checkOutTime)
        return (
          <span className={`inline-flex whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium ${STATUS_TONES[state]}`}>
            {STATUS_LABELS[state]}
          </span>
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
      render: (r) => {
        const checkInIso = r.checkInDate?.slice(0, 10)
        const pastWindow = arrivalState(checkInIso, todayIso, checkOutTime) === "no_show_due"
        // Only today's arrivals are gated — an overdue one (checkInIso <
        // todayIso) has already passed its check-in time by definition.
        const checkInReady = checkInIso !== todayIso || !checkInTime || currentTimeHHMM() >= checkInTime
        return (
          <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            <PlainIconButton icon={EyeIcon} label="View booking" onClick={() => onView(r)} />
            <button
              type="button"
              onClick={() => onCancel(r)}
              className="shrink-0 rounded-lg border border-border-strong px-3.5 py-1.5 text-sm font-semibold text-button-secondary-text transition hover:bg-foreground/5 hover:text-foreground"
            >
              Cancel
            </button>
            {pastWindow ? (
              <button
                type="button"
                onClick={() => onNoShow(r)}
                className="shrink-0 rounded-lg bg-danger px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-danger-hover"
              >
                No Show
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onCheckIn(r)}
                disabled={!checkInReady}
                title={checkInReady ? undefined : `Available from ${formatTime12h(checkInTime)}`}
                className="shrink-0 rounded-lg bg-accent px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-accent"
              >
                {checkInReady ? "Check In" : `From ${formatTime12h(checkInTime)}`}
              </button>
            )}
          </div>
        )
      },
    },
  ]

  return <DataTable columns={columns} rows={bookings} rowKey={(r) => r._id} onRowClick={onView} maxHeight={560} minWidth={920} />
}
