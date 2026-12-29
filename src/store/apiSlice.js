import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react"

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"

const rawBaseQuery = fetchBaseQuery({ baseUrl: API_BASE_URL, credentials: "include" })

// `.unwrap()` on a failed mutation/query throws the `error` object as-is,
// which for fetchBaseQuery is `{status, data}` — not an `Error` with
// `.message`. Every component across the app already does
// `catch (err) { setError(err.message) }`; rather than touch every call
// site, attach `.message` here once so that pattern keeps working verbatim.
async function baseQueryWithNormalizedErrors(args, api, extraOptions) {
  const result = await rawBaseQuery(args, api, extraOptions)
  if (result.error) {
    result.error.message = result.error.data?.error || "Something went wrong."
  }
  return result
}

// Single RTK Query slice for the whole STAY PILOT API. `credentials: "include"`
// is what makes the httpOnly session cookie round-trip between the Vite
// dev server (localhost:5173) and this API (localhost:4000) — see
// backend/README.md.
export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithNormalizedErrors,
  tagTypes: ["Auth", "Property", "RoomType", "Room", "Guest", "Reservation"],
  endpoints: (builder) => ({
    // ───────────────────────── Auth ─────────────────────────
    registerSendOtp: builder.mutation({
      query: (body) => ({ url: "/api/auth/register/send-otp", method: "POST", body }),
    }),
    registerVerifyOtp: builder.mutation({
      query: (body) => ({ url: "/api/auth/register/verify-otp", method: "POST", body }),
      invalidatesTags: ["Auth"],
    }),
    loginSendOtp: builder.mutation({
      query: (body) => ({ url: "/api/auth/login/send-otp", method: "POST", body }),
    }),
    loginVerifyOtp: builder.mutation({
      query: (body) => ({ url: "/api/auth/login/verify-otp", method: "POST", body }),
      invalidatesTags: ["Auth"],
    }),
    logout: builder.mutation({
      query: () => ({ url: "/api/auth/logout", method: "POST" }),
      invalidatesTags: ["Auth"],
    }),
    getMe: builder.query({
      query: () => "/api/auth/me",
      providesTags: ["Auth"],
    }),

    // ───────────────────────── Properties ─────────────────────────
    listProperties: builder.query({
      query: () => "/api/properties",
      providesTags: (result) =>
        result?.properties
          ? [...result.properties.map((p) => ({ type: "Property", id: p._id })), { type: "Property", id: "LIST" }]
          : [{ type: "Property", id: "LIST" }],
    }),
    getProperty: builder.query({
      query: (id) => `/api/properties/${id}`,
      providesTags: (result, error, id) => [{ type: "Property", id }],
    }),
    createProperty: builder.mutation({
      query: (body) => ({ url: "/api/properties", method: "POST", body }),
      invalidatesTags: [{ type: "Property", id: "LIST" }],
    }),
    updateProperty: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/properties/${id}`, method: "PATCH", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Property", id },
        { type: "Property", id: "LIST" },
      ],
    }),
    // ───────────────────────── Room Types ─────────────────────────
    listRoomTypes: builder.query({
      query: (propertyId) => ({ url: "/api/room-types", params: { propertyId } }),
      providesTags: (result) =>
        result?.roomTypes
          ? [...result.roomTypes.map((rt) => ({ type: "RoomType", id: rt._id })), { type: "RoomType", id: "LIST" }]
          : [{ type: "RoomType", id: "LIST" }],
    }),
    // Same /api/room-types route as listRoomTypes, but a distinct cache
    // entry keyed on page/limit/search too — RoomTypesCard's own backend-
    // paginated table, kept separate from listRoomTypes' plain
    // propertyId-only cache (PropertySettings' full fetch for RoomsCard's
    // dropdown options and per-type room counts).
    listRoomTypesPaged: builder.query({
      query: ({ propertyId, page, limit, search }) => ({
        url: "/api/room-types",
        params: { propertyId, page, limit, search: search || undefined },
      }),
      providesTags: (result) =>
        result?.roomTypes
          ? [...result.roomTypes.map((rt) => ({ type: "RoomType", id: rt._id })), { type: "RoomType", id: "LIST" }]
          : [{ type: "RoomType", id: "LIST" }],
    }),
    createRoomType: builder.mutation({
      query: (body) => ({ url: "/api/room-types", method: "POST", body }),
      invalidatesTags: [{ type: "RoomType", id: "LIST" }],
    }),
    updateRoomType: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/room-types/${id}`, method: "PATCH", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "RoomType", id },
        { type: "RoomType", id: "LIST" },
      ],
    }),
    deleteRoomType: builder.mutation({
      query: (id) => ({ url: `/api/room-types/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "RoomType", id: "LIST" }],
    }),

    // ───────────────────────── Rooms ─────────────────────────
    listRooms: builder.query({
      query: (propertyId) => ({ url: "/api/rooms", params: { propertyId } }),
      providesTags: (result) =>
        result?.rooms
          ? [...result.rooms.map((r) => ({ type: "Room", id: r._id })), { type: "Room", id: "LIST" }]
          : [{ type: "Room", id: "LIST" }],
    }),
    // Same /api/rooms route as listRooms, but a distinct cache entry keyed
    // on the date range too — Create Booking's room picker (Step 2) calls
    // this once check-in/check-out are set, to mark each room's
    // `availableForDates` without disturbing listRooms' plain
    // propertyId-only cache used elsewhere (RoomsCard, Room Status).
    listRoomsForDates: builder.query({
      query: ({ propertyId, checkInDate, checkOutDate, excludeReservationId }) => ({
        url: "/api/rooms",
        params: { propertyId, checkInDate, checkOutDate, excludeReservationId },
      }),
      providesTags: (result) =>
        result?.rooms
          ? [...result.rooms.map((r) => ({ type: "Room", id: r._id })), { type: "Room", id: "LIST" }]
          : [{ type: "Room", id: "LIST" }],
    }),
    // RoomsCard's own backend-paginated table — same opt-in-via-`page`
    // contract as Bookings, kept as a distinct cache entry from listRooms'
    // plain propertyId-only fetch (used elsewhere for the full room list).
    listRoomsPaged: builder.query({
      query: ({ propertyId, page, limit, search, roomTypeId, floor }) => ({
        url: "/api/rooms",
        params: { propertyId, page, limit, search: search || undefined, roomTypeId: roomTypeId || undefined, floor: floor || undefined },
      }),
      providesTags: (result) =>
        result?.rooms
          ? [...result.rooms.map((r) => ({ type: "Room", id: r._id })), { type: "Room", id: "LIST" }]
          : [{ type: "Room", id: "LIST" }],
    }),
    createRoom: builder.mutation({
      query: (body) => ({ url: "/api/rooms", method: "POST", body }),
      invalidatesTags: [{ type: "Room", id: "LIST" }],
    }),
    bulkCreateRooms: builder.mutation({
      query: (body) => ({ url: "/api/rooms/bulk", method: "POST", body }),
      invalidatesTags: [{ type: "Room", id: "LIST" }],
    }),
    updateRoom: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/rooms/${id}`, method: "PATCH", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Room", id },
        { type: "Room", id: "LIST" },
      ],
    }),
    deleteRoom: builder.mutation({
      query: (id) => ({ url: `/api/rooms/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Room", id: "LIST" }],
    }),
    updateRoomStatus: builder.mutation({
      query: ({ id, housekeepingStatus }) => ({
        url: `/api/rooms/${id}/status`,
        method: "PATCH",
        body: { housekeepingStatus },
      }),
      // Optimistically patch this room's status directly in the listRooms
      // cache entry for `propertyId` (client-side only — not sent in the
      // request body) instead of waiting on a round trip, rolling the patch
      // back if the request fails. `propertyId` must match the arg the
      // RoomStatus page's useListRoomsQuery(selectedId) was called with.
      async onQueryStarted({ id, housekeepingStatus, propertyId }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          apiSlice.util.updateQueryData("listRooms", propertyId, (draft) => {
            const room = draft.rooms?.find((r) => r._id === id)
            if (room) room.housekeepingStatus = housekeepingStatus
          })
        )
        try {
          await queryFulfilled
        } catch {
          patchResult.undo()
        }
      },
    }),

    // ───────────────────────── Guests ─────────────────────────
    searchGuests: builder.query({
      query: (search) => ({ url: "/api/guests", params: { search: search ?? "" } }),
      providesTags: [{ type: "Guest", id: "LIST" }],
    }),
    createGuest: builder.mutation({
      query: (body) => ({ url: "/api/guests", method: "POST", body }),
      invalidatesTags: [{ type: "Guest", id: "LIST" }],
    }),
    // Edit Booking's Guests step — an already-persisted guest gets its
    // name/phone/address updated in place rather than a fresh Guest doc
    // created on every save (which is what the create flow intentionally
    // does, since there's no existing record to update yet).
    updateGuest: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/guests/${id}`, method: "PATCH", body }),
      invalidatesTags: (result, error, { id }) => [{ type: "Guest", id }, { type: "Guest", id: "LIST" }],
    }),
    // Guest Check-in's ID-capture step — attaches a scan to a guest who
    // already exists (their booking was made without one on file yet).
    // `formData` (aadhaarNumber + idScanFront/idScanBack) is passed through
    // as-is rather than spread — spreading a FormData instance doesn't copy
    // its entries the way spreading a plain object does. Same "fetchBaseQuery
    // lets the browser set the multipart boundary" deal as createGuest above.
    addGuestDocument: builder.mutation({
      query: ({ id, formData }) => ({ url: `/api/guests/${id}/documents`, method: "POST", body: formData }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Guest", id },
        { type: "Reservation", id: "LIST" },
      ],
    }),
    // Triggered (via the lazy hook) right after an Aadhaar scan extracts a
    // 12-digit number — an Aadhaar card itself never prints a phone number,
    // but a returning guest's existing record already has one on file.
    findGuestByAadhaar: builder.query({
      query: (aadhaarNumber) => ({ url: "/api/guests/lookup-by-aadhaar", params: { aadhaarNumber } }),
    }),
    // Proxies an Aadhaar scan to the backend, which calls OpenAI (GPT-4o
    // Vision) to extract it — no toast on success, this is an inline
    // autofill step, not a user-facing create/update action.
    scanAadhaarImage: builder.mutation({
      query: (body) => ({ url: "/api/guests/scan-aadhaar", method: "POST", body }),
    }),

    // ───────────────────────── Reservations ─────────────────────────
    listReservations: builder.query({
      query: ({ propertyId, status, search, from, to, page, limit }) => ({
        url: "/api/reservations",
        params: { propertyId, status: status || undefined, search: search || undefined, from, to, page, limit },
      }),
      providesTags: (result) =>
        result?.reservations
          ? [
            ...result.reservations.map((r) => ({ type: "Reservation", id: r._id })),
            { type: "Reservation", id: "LIST" },
          ]
          : [{ type: "Reservation", id: "LIST" }],
    }),
    getReservation: builder.query({
      query: (id) => `/api/reservations/${id}`,
      providesTags: (result, error, id) => [{ type: "Reservation", id }],
    }),
    createReservation: builder.mutation({
      query: (body) => ({ url: "/api/reservations", method: "POST", body }),
      invalidatesTags: [{ type: "Reservation", id: "LIST" }],
    }),
    updateReservation: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/reservations/${id}`, method: "PATCH", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
        { type: "Room", id: "LIST" },
      ],
    }),
    cancelReservation: builder.mutation({
      query: ({ id, reason }) => ({ url: `/api/reservations/${id}/cancel`, method: "PATCH", body: { reason } }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
      ],
    }),
    markNoShow: builder.mutation({
      query: (id) => ({ url: `/api/reservations/${id}/no-show`, method: "PATCH" }),
      invalidatesTags: (result, error, id) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
      ],
    }),
    checkInReservation: builder.mutation({
      query: (id) => ({ url: `/api/reservations/${id}/check-in`, method: "PATCH" }),
      // Check-in/out also flip the room's housekeeping status server-side
      // (PRD.md §4.2), so the Room Status board needs to refetch too.
      invalidatesTags: (result, error, id) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
        { type: "Room", id: "LIST" },
      ],
    }),
    checkOutReservation: builder.mutation({
      query: (id) => ({ url: `/api/reservations/${id}/check-out`, method: "PATCH" }),
      invalidatesTags: (result, error, id) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
        { type: "Room", id: "LIST" },
      ],
    }),
    transferRoom: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/reservations/${id}/transfer-room`, method: "PATCH", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
        { type: "Room", id: "LIST" },
      ],
    }),
    changeCheckoutDate: builder.mutation({
      query: ({ id, checkOutDate }) => ({ url: `/api/reservations/${id}/checkout-date`, method: "PATCH", body: { checkOutDate } }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
      ],
    }),
    addReservationPayment: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/reservations/${id}/payments`, method: "POST", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
      ],
    }),
    addReservationCharge: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/reservations/${id}/charges`, method: "POST", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
      ],
    }),
    addReservationDiscount: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/api/reservations/${id}/discounts`, method: "POST", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Reservation", id },
        { type: "Reservation", id: "LIST" },
      ],
    }),
  }),
})

export const {
  useRegisterSendOtpMutation,
  useRegisterVerifyOtpMutation,
  useLoginSendOtpMutation,
  useLoginVerifyOtpMutation,
  useLogoutMutation,
  useGetMeQuery,
  useListPropertiesQuery,
  useGetPropertyQuery,
  useCreatePropertyMutation,
  useUpdatePropertyMutation,
  useListRoomTypesQuery,
  useListRoomTypesPagedQuery,
  useCreateRoomTypeMutation,
  useUpdateRoomTypeMutation,
  useDeleteRoomTypeMutation,
  useListRoomsQuery,
  useListRoomsForDatesQuery,
  useListRoomsPagedQuery,
  useCreateRoomMutation,
  useBulkCreateRoomsMutation,
  useUpdateRoomMutation,
  useDeleteRoomMutation,
  useUpdateRoomStatusMutation,
  useLazySearchGuestsQuery,
  useCreateGuestMutation,
  useUpdateGuestMutation,
  useAddGuestDocumentMutation,
  useLazyFindGuestByAadhaarQuery,
  useScanAadhaarImageMutation,
  useListReservationsQuery,
  useGetReservationQuery,
  useCreateReservationMutation,
  useUpdateReservationMutation,
  useCancelReservationMutation,
  useMarkNoShowMutation,
  useCheckInReservationMutation,
  useCheckOutReservationMutation,
  useTransferRoomMutation,
  useChangeCheckoutDateMutation,
  useAddReservationPaymentMutation,
  useAddReservationChargeMutation,
  useAddReservationDiscountMutation,
} = apiSlice
