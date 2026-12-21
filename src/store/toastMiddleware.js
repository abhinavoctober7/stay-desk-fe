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
  uploadLogo: "Logo uploaded",
  removeLogo: "Logo removed",
  createRoomType: "Room type added",
  deleteRoomType: "Room type removed",
  createRoom: "Room added",
  deleteRoom: "Room removed",
  updateRoomStatus: "Room status updated",
  createGuest: "Guest added",
  createReservation: "Reservation created",
  cancelReservation: "Reservation cancelled",
  checkInReservation: "Guest checked in",
  checkOutReservation: "Guest checked out",
}

// Surfaces every RTK Query mutation's result as a toast — success or error,
// for every endpoint in apiSlice.js, without each component wiring its own.
export const toastMiddleware = () => (next) => (action) => {
  if (action.meta?.arg?.type === "mutation") {
    const { endpointName } = action.meta.arg
    if (isRejectedWithValue(action)) {
      toast.error(action.payload?.message || "Something went wrong.")
    } else if (isFulfilled(action) && SUCCESS_MESSAGES[endpointName]) {
      toast.success(SUCCESS_MESSAGES[endpointName])
    }
  }
  return next(action)
}
