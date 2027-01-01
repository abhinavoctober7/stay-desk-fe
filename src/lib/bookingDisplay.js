// Shared booking-row display helpers — one room-summary format used
// everywhere a booking's room allocations are shown in a dense list
// (Bookings, Check-In/Check-Out), so the "Room 204 · Deluxe ×2" shape
// can't drift apart between them.

import { addDays } from "./date"
import { currentTimeHHMM } from "./time"

// "<roomNumbers> · <roomType labels>" pieces, e.g. roomNumbers "204, 205"
// and roomLabel "Deluxe ×2" for two Deluxe rooms on one booking.
export function summarizeRooms(rooms) {
  const roomTypeCounts = new Map()
  for (const room of rooms) {
    const name = room.roomTypeId?.name ?? "Room"
    roomTypeCounts.set(name, (roomTypeCounts.get(name) ?? 0) + 1)
  }
  const roomLabel = [...roomTypeCounts.entries()]
    .map(([name, count]) => (count > 1 ? `${name} ×${count}` : name))
    .join(", ")
  const roomNumbers = rooms.map((room) => room.roomId?.roomNumber).filter(Boolean).join(", ")
  return { roomLabel, roomNumbers }
}

// Whether a still-unarrived confirmed booking is now past its arrival
// window — so overdue that Check-In shouldn't be offered anymore, only
// No-Show/Cancel (Check-In/Check-Out's Arrivals tab). The window is
// [checkInDate@checkInTime, (checkInDate+1)@checkOutTime]: a guest can still
// be checked in very late the night after their scheduled date, right up to
// the next day's checkout-time cutoff — only past that point do they count
// as a no-show rather than just "running late."
export function isPastArrivalWindow(checkInIso, todayIso, checkOutTime) {
  if (checkInIso >= todayIso) return false
  if (!checkOutTime) return true
  const dayAfterCheckIn = addDays(checkInIso, 1)
  if (dayAfterCheckIn < todayIso) return true
  return currentTimeHHMM() >= checkOutTime
}
