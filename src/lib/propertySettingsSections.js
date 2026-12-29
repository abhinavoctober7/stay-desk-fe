// Shared between Sidebar.jsx (sub-nav links) and PropertySettings.jsx (which
// section's Form fields/cards to render) — kept in its own tiny module
// rather than exported from the page itself, since Sidebar is part of
// AppLayout (always loaded) and importing straight from the page would pull
// PropertySettings' whole lazy-loaded chunk into the main bundle.
export const PROPERTY_SETTINGS_SECTIONS = [
  { key: "details", label: "Property Details", titles: ["Property Information", "Address", "Check-in / Check-out"] },
  { key: "room-types", label: "Room Types", titles: [] },
  { key: "rooms", label: "Rooms", titles: [] },
  { key: "invoicing", label: "Invoicing", titles: ["Invoice Configuration"] },
]
