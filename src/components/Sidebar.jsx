import { NavLink } from "react-router-dom"
import {
  GridIcon,
  BedIcon,
  CalendarIcon,
  ReservationIcon,
  CheckInIcon,
  ReceiptIcon,
  UsersIcon,
  BuildingIcon,
  ChevronLeftIcon,
} from "./icons"
import LogoutButton from "./LogoutButton"
import PropertySwitcher from "./PropertySwitcher"

// Left-hand navigation rail — one entry per Hotel Operations module
// (PRD.md §4, "B. Hotel Operations", items 5–12). Self-contained: it reads
// the current route to highlight the active row.
const MAIN_NAV = [
  { label: "Hotel Dashboard", href: "/", Icon: GridIcon },
  { label: "Room Status", href: "/room-status", Icon: BedIcon },
  { label: "Stay Calendar", href: "/stay-calendar", Icon: CalendarIcon },
  { label: "Reservations", href: "/reservations", Icon: ReservationIcon },
  { label: "Guest Check-in/Out", href: "/guest-check-in-out", Icon: CheckInIcon },
  { label: "Billing & Payments", href: "/billing", Icon: ReceiptIcon },
  { label: "Users & Roles", href: "/users-roles", Icon: UsersIcon },
  { label: "Property Settings", href: "/property-settings", Icon: BuildingIcon },
]

function NavRow({ href, label, Icon }) {
  return (
    <NavLink
      to={href}
      end={href === "/"}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2 text-base transition-colors ${
          isActive
            ? "bg-nav-surface font-medium text-foreground"
            : "text-tertiary hover:bg-nav-surface hover:text-foreground"
        }`
      }
    >
      <Icon className="h-[18px] w-[18px] shrink-0" />
      <span className="truncate">{label}</span>
    </NavLink>
  )
}

// `onHide` is optional — pass it to show a "hide sidebar" chevron, right-
// aligned, just above the property switcher and its divider line.
export default function Sidebar({ onHide, className = "" }) {
  return (
    <aside
      className={`flex h-full w-64 shrink-0 flex-col border-b border-r border-border px-3 pt-4 pb-2 ${className}`}
    >
      <nav className="mt-2 flex flex-col gap-0.5">
        {MAIN_NAV.map((item) => (
          <NavRow key={item.href} {...item} />
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-2.5">
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            aria-label="Hide sidebar"
            className="flex shrink-0 items-center justify-center self-end rounded-md border border-border bg-nav-surface p-1.5 text-muted transition hover:bg-white/5 hover:text-foreground"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
        )}
        <div className="flex flex-col gap-2.5 border-t border-border pt-2.5">
          <PropertySwitcher />
          <LogoutButton />
        </div>
      </div>
    </aside>
  )
}
