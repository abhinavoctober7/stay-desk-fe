// Create Booking Step 1 "source of coming" — fixed list so reporting can
// group bookings by source reliably. Values must match backend's
// BOOKING_SOURCES (Reservation.js).
export const BOOKING_SOURCE_OPTIONS = [
  { value: "walk_in", label: "Walk-in" },
  { value: "direct_phone_email", label: "Direct (Phone/Email)" },
  { value: "website", label: "Website" },
  { value: "ota_booking_com", label: "OTA — Booking.com" },
  { value: "ota_makemytrip", label: "OTA — MakeMyTrip" },
  { value: "ota_agoda", label: "OTA — Agoda" },
  { value: "travel_agent", label: "Travel Agent" },
  { value: "corporate", label: "Corporate" },
  { value: "referral", label: "Referral" },
]

export const BOOKING_SOURCE_LABELS = Object.fromEntries(BOOKING_SOURCE_OPTIONS.map((o) => [o.value, o.label]))
