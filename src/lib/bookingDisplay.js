// Shared booking-row display helpers — one room-summary format used
// everywhere a booking's room allocations are shown in a dense list
// (Bookings, Check-In/Check-Out), so the "Room 204 · Deluxe ×2" shape
// can't drift apart between them.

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
