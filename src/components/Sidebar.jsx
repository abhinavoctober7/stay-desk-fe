import { NavLink, useLocation } from "react-router-dom"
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
  ChevronRightIcon,
  SunIcon,
  MoonIcon,
} from "./icons"
import LogoutButton from "./LogoutButton"
import PropertySwitcher from "./PropertySwitcher"
import { useTheme } from "../lib/ThemeContext"
import { PROPERTY_SETTINGS_SECTIONS } from "../lib/propertySettingsSections"

// Left-hand navigation rail — one entry per Hotel Operations module
// (PRD.md §4, "B. Hotel Operations", items 5–12). Self-contained: it reads
// the current route to highlight the active row. Property Settings is
// rendered separately below, as an expandable group with its own submodule
// sub-links, rather than a single flat row like the rest of these.
const MAIN_NAV = [
  { label: "Hotel Dashboard", href: "/", Icon: GridIcon },
  { label: "Room Status", href: "/room-status", Icon: BedIcon },
  { label: "Stay Calendar", href: "/stay-calendar", Icon: CalendarIcon },
  { label: "Bookings", href: "/reservations", Icon: ReservationIcon },
  { label: "Check-In/Check-Out", href: "/guest-check-in-out", Icon: CheckInIcon },
  { label: "Billing & Payments", href: "/billing", Icon: ReceiptIcon },
  { label: "Users & Roles", href: "/users-roles", Icon: UsersIcon },
]

// `forceActive` — Property Settings' own row needs to stay highlighted on
// every /property-settings/* submodule route, not just the exact `href` it
// links to (NavLink's own prefix match only covers that one path).
function NavRow({ href, label, Icon, collapsed, forceActive = false }) {
  return (
    <NavLink
      to={href}
      end={href === "/"}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-base transition-colors ${collapsed ? "justify-center" : ""} ${
          isActive || forceActive
            ? "bg-foreground/15 font-medium text-foreground"
            : "text-tertiary hover:bg-nav-surface hover:text-foreground"
        }`
      }
    >
      <Icon className="h-[18px] w-[18px] shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
      {/* Collapsed rail has no label on screen — a hover tooltip stands in
          for it. A custom popover rather than the native `title` attribute,
          so it appears instantly and consistently instead of depending on
          the browser's own hover-delay tooltip. */}
      {collapsed && (
        <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md border border-border bg-nav-surface px-2 py-1 text-xs font-medium text-foreground opacity-0 shadow-lg shadow-black/40 transition group-hover:opacity-100">
          {label}
        </span>
      )}
    </NavLink>
  )
}

// `onHide`/`onShow` toggle between the full labeled rail and a narrow
// icon-only one — nav items stay mounted and clickable either way, rather
// than the whole sidebar disappearing behind a floating expand button.
export default function Sidebar({ collapsed = false, onHide, onShow, className = "" }) {
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  // "Expanded" purely by current route, not click-to-toggle state — land on
  // any /property-settings/* page (direct link, refresh, or the row itself)
  // and its submodule sub-links are already showing, no extra click needed.
  const inPropertySettings = location.pathname.startsWith("/property-settings")

  return (
    <aside
      className={`flex h-full ${collapsed ? "w-16" : "w-64"} shrink-0 flex-col border-b border-r border-border px-3 pt-4 pb-2 transition-[width] ${className}`}
    >
      <nav className="mt-2 flex flex-col gap-0.5">
        {MAIN_NAV.map((item) => (
          <NavRow key={item.href} {...item} collapsed={collapsed} />
        ))}

        <NavRow
          href="/property-settings/details"
          label="Property Settings"
          Icon={BuildingIcon}
          collapsed={collapsed}
          forceActive={inPropertySettings}
        />
        {!collapsed && inPropertySettings && (
          <div className="ml-4 flex flex-col gap-0.5 border-l border-border pl-3">
            {PROPERTY_SETTINGS_SECTIONS.map((s) => (
              <NavLink
                key={s.key}
                to={`/property-settings/${s.key}`}
                // Same persistent-highlight idea as the main rail's active
                // row, just a lighter tint (bg-foreground/8 vs /15) — a
                // submodule reads as nested under Property Settings, not a
                // sibling of equal weight to it.
                className={({ isActive }) =>
                  `truncate rounded-md px-3 py-1.5 text-sm transition-colors ${
                    isActive
                      ? "bg-foreground/8 font-medium text-foreground"
                      : "text-tertiary hover:bg-nav-surface hover:text-foreground"
                  }`
                }
              >
                {s.label}
              </NavLink>
            ))}
          </div>
        )}
      </nav>

      <div className="mt-auto flex flex-col gap-2.5">
        <div className={`flex gap-2 ${collapsed ? "flex-col items-center" : "items-center justify-between"}`}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex shrink-0 items-center justify-center rounded-md border border-border bg-nav-surface p-1.5 text-muted transition hover:bg-foreground/5 hover:text-foreground"
          >
            {theme === "dark" ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={collapsed ? onShow : onHide}
            aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
            className="flex shrink-0 items-center justify-center rounded-md border border-border bg-nav-surface p-1.5 text-muted transition hover:bg-foreground/5 hover:text-foreground"
          >
            {collapsed ? <ChevronRightIcon className="h-4 w-4" /> : <ChevronLeftIcon className="h-4 w-4" />}
          </button>
        </div>
        {!collapsed && (
          <div className="flex flex-col gap-2.5 border-t border-border pt-2.5">
            <PropertySwitcher />
            <LogoutButton />
          </div>
        )}
      </div>
    </aside>
  )
}
