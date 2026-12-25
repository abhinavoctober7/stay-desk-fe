// Shared by AddRoomTypeModal and EditRoomTypeModal — same required fields,
// same rules, so an edit and a create never drift out of sync.
export const ROOM_TYPE_ERROR_CLASS = "!border-danger focus:!border-danger focus:!ring-danger/30"

export function validateRoomTypeFields({ name, basePrice, maxOccupancy, maxChildOccupancy }) {
  const errors = {}
  if (!name || name.trim().length < 2) errors.name = "Enter a valid room type name."

  const price = Number(basePrice)
  if (basePrice === "" || !Number.isFinite(price) || price < 0) errors.basePrice = "Enter a valid base price."

  const occupancy = Number(maxOccupancy)
  if (maxOccupancy === "" || !Number.isFinite(occupancy) || occupancy < 1) errors.maxOccupancy = "Enter a valid max occupancy."

  const childOccupancy = Number(maxChildOccupancy)
  if (maxChildOccupancy === "" || !Number.isFinite(childOccupancy) || childOccupancy < 0) {
    errors.maxChildOccupancy = "Enter a valid max children count."
  }

  return errors
}
