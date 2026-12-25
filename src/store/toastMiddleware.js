import { isFulfilled, isRejectedWithValue } from "@reduxjs/toolkit"
import { toast } from "sonner"

// Human label shown on a successful mutation — queries aren't covered here
// (a background list refetch succeeding isn't news), only explicit actions.
// Endpoints with no entry just don't toast on success (errors always do).
const SUCCESS_MESSAGES = {
  registerSendOtp: "OTP sent",
  registerVerifyOtp: "Account created",
  loginSendOtp: "OTP sent",
  loginVerifyOtp: "Signed in",
  logout: "Signed out",
  createProperty: "Property created",
  updateProperty: "Property saved",
  createRoomType: "Room type added",
  updateRoomType: "Room type updated",
  deleteRoomType: "Room type removed",
  createRoom: "Room added",
  bulkCreateRooms: "Rooms added",
  updateRoom: "Room updated",
  deleteRoom: "Room removed",
  updateRoomStatus: "Room status updated",
  createGuest: "Guest added",
  createReservation: "Booking created",
  cancelReservation: "Booking cancelled",
  checkInReservation: "Guest checked in",
  checkOutReservation: "Guest checked out",
  addReservationPayment: "Payment recorded",
  addReservationCharge: "Charge added",
  addReservationDiscount: "Discount added",
}

// Every toast is colored purely by the API call's outcome — green for any
// successful mutation, red for any error — not by what the action was.
const SUCCESS_STYLE = {
  background: "#008000",
  color: "#fff",
  border: "1px solid #008000",
}
const ERROR_STYLE = {
  background: "#CD1C18",
  color: "#fff",
  border: "1px solid #CD1C18",
}

// Title-cases every toast message — including backend error text we don't
// control the casing of (e.g. "1 room(s) still use this room type...").
function toTitleCase(message) {
  return message.replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}

// Surfaces every RTK Query mutation's result as a toast — success or error,
// for every endpoint in apiSlice.js, without each component wiring its own.
export const toastMiddleware = () => (next) => (action) => {
  if (action.meta?.arg?.type === "mutation") {
    const { endpointName } = action.meta.arg
    if (isRejectedWithValue(action)) {
      const message = action.payload?.message || "Something went wrong."
      toast.error(toTitleCase(message), { style: ERROR_STYLE })
    } else if (isFulfilled(action) && SUCCESS_MESSAGES[endpointName]) {
      toast.success(toTitleCase(SUCCESS_MESSAGES[endpointName]), { style: SUCCESS_STYLE })
    }
  }
  return next(action)
}
