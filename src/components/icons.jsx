// Shared inline SVG icon set for the app.

// STAY PILOT brand mark — an 8-spoke coral sunburst.
export function Sunburst({ className = "h-8 w-8 text-accent" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i * Math.PI) / 4
        const x = 12 + Math.cos(a) * 8
        const y = 12 + Math.sin(a) * 8
        return <line key={i} x1="12" y1="12" x2={x} y2={y} />
      })}
    </svg>
  )
}

// Shared stroke style for the line-based sidebar nav icons.
function NavIcon({ className = "h-[18px] w-[18px]", children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

// Menu (hamburger) — sidebar show/hide toggle.
export function MenuIcon({ className }) {
  return (
    <NavIcon className={className}>
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </NavIcon>
  )
}

// Plus — "add" affordance (e.g. "+ Add Property").
export function PlusIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M12 5v14M5 12h14" />
    </NavIcon>
  )
}

export function MinusIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M5 12h14" />
    </NavIcon>
  )
}

// Chevron down — dropdown affordance (e.g. the property switcher).
export function ChevronDownIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="m6 9 6 6 6-6" />
    </NavIcon>
  )
}

// Checkmark — selected-row indicator in custom dropdowns.
export function CheckIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M20 6 9 17l-5-5" />
    </NavIcon>
  )
}

// Left/right chevrons — calendar month navigation.
export function ChevronLeftIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="m15 18-6-6 6-6" />
    </NavIcon>
  )
}

export function ChevronRightIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="m9 18 6-6-6-6" />
    </NavIcon>
  )
}

// X — modal close affordance.
export function CloseIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </NavIcon>
  )
}

// Eye — view/edit-row affordance (e.g. opening a room type's details).
export function EyeIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z" />
      <circle cx="12" cy="12" r="3" />
    </NavIcon>
  )
}

// Pencil — edit-row affordance (e.g. editing a confirmed booking).
export function PencilIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </NavIcon>
  )
}

// Trash — delete-row affordance (e.g. removing a tax config row).
export function TrashIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </NavIcon>
  )
}

// Grid — hotel dashboard / overview.
export function GridIcon({ className }) {
  return (
    <NavIcon className={className}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </NavIcon>
  )
}

// Bed — room status management.
export function BedIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7" />
      <path d="M3 18h18" />
      <path d="M3 11V7" />
      <path d="M7 11V9a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </NavIcon>
  )
}

// Calendar — stay calendar.
export function CalendarIcon({ className }) {
  return (
    <NavIcon className={className}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </NavIcon>
  )
}

// Upward arrow into a tray — document/image upload.
export function UploadIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M12 16V4" />
      <path d="M7 9l5-5 5 5" />
      <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </NavIcon>
  )
}

// Clipboard — reservations management.
export function ReservationIcon({ className }) {
  return (
    <NavIcon className={className}>
      <rect x="6" y="4" width="12" height="17" rx="2" />
      <path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
      <line x1="9" y1="11" x2="15" y2="11" />
      <line x1="9" y1="15" x2="13" y2="15" />
    </NavIcon>
  )
}

// Door with an arrow — guest check-in / check-out.
export function CheckInIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M13 21H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h7" />
      <path d="M15 12h7" />
      <path d="M19 8l4 4-4 4" />
    </NavIcon>
  )
}

// Receipt — billing & payments.
export function ReceiptIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M5 3v18l2.5-1.5L10 21l2.5-1.5L15 21l2.5-1.5L20 21V3H5z" />
      <line x1="9" y1="8" x2="16" y2="8" />
      <line x1="9" y1="12" x2="16" y2="12" />
    </NavIcon>
  )
}

// People — users, roles & audit logs.
export function UsersIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </NavIcon>
  )
}

// Building — property settings.
export function BuildingIcon({ className }) {
  return (
    <NavIcon className={className}>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <line x1="9" y1="7" x2="9" y2="7" />
      <line x1="15" y1="7" x2="15" y2="7" />
      <line x1="9" y1="11" x2="9" y2="11" />
      <line x1="15" y1="11" x2="15" y2="11" />
      <path d="M10 21v-3a2 2 0 0 1 4 0v3" />
    </NavIcon>
  )
}

// Padlock — "secure access" auth-page footer.
export function LockIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

// WhatsApp glyph — primary OTP delivery channel.
export function WhatsAppIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.96-.95 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51-.17-.01-.37-.01-.57-.01-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.5 9.5 0 0 1-4.83-1.32l-.35-.21-3.59.94.96-3.5-.23-.36a9.5 9.5 0 1 1 8.05 4.45zM20.52 3.48A11.82 11.82 0 0 0 12.04 0C5.46 0 .1 5.36.1 11.94c0 2.1.55 4.16 1.6 5.97L0 24l6.25-1.64a11.9 11.9 0 0 0 5.79 1.47h.01c6.58 0 11.94-5.36 11.94-11.94 0-3.19-1.24-6.19-3.47-8.41z" />
    </svg>
  )
}

// Speech bubble — SMS (text) OTP delivery channel.
export function MessageIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  )
}

// Sun — switch to light mode (shown while dark mode is active).
export function SunIcon({ className }) {
  return (
    <NavIcon className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </NavIcon>
  )
}

// Moon — switch to dark mode (shown while light mode is active).
export function MoonIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </NavIcon>
  )
}

// Person with an X — Mark No-Show row action.
export function UserXIcon({ className }) {
  return (
    <NavIcon className={className}>
      <path d="M16 19v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V19" />
      <circle cx="9.5" cy="7" r="3.5" />
      <path d="m17 10 4 4" />
      <path d="m21 10-4 4" />
    </NavIcon>
  )
}
