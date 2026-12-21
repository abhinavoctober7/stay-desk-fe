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

export default function Sidebar({ className = "" }) {
  return (
    <aside
      className={`flex h-full w-64 shrink-0 flex-col border-b border-r border-border px-3 pt-4 pb-2 ${className}`}
    >
      <nav className="mt-2 flex flex-col gap-0.5">
        {MAIN_NAV.map((item) => (
          <NavRow key={item.href} {...item} />
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-2.5 border-t border-border pt-2.5">
        <PropertySwitcher />
        <LogoutButton />
      </div>
    </aside>
  )
}
