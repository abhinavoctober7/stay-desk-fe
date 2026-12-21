const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"

// Thin fetch wrapper for the STAY DESK API. `credentials: "include"` is what
// makes the httpOnly session cookie round-trip between the Vite dev server
// (localhost:5173) and this API (localhost:4000) — see backend/README.md.
async function request(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || "Something went wrong.")
  return data
}

export const api = {
  registerSendOtp: (payload) => request("/api/auth/register/send-otp", { method: "POST", body: payload }),
  registerVerifyOtp: (payload) => request("/api/auth/register/verify-otp", { method: "POST", body: payload }),
  loginSendOtp: (payload) => request("/api/auth/login/send-otp", { method: "POST", body: payload }),
  loginVerifyOtp: (payload) => request("/api/auth/login/verify-otp", { method: "POST", body: payload }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  me: () => request("/api/auth/me"),
  listProperties: () => request("/api/properties"),
  createProperty: (payload) => request("/api/properties", { method: "POST", body: payload }),
  getProperty: (id) => request(`/api/properties/${id}`),
  updateProperty: (id, payload) => request(`/api/properties/${id}`, { method: "PATCH", body: payload }),
  listRoomTypes: (propertyId) => request(`/api/room-types?propertyId=${propertyId}`),
  createRoomType: (payload) => request("/api/room-types", { method: "POST", body: payload }),
  deleteRoomType: (id) => request(`/api/room-types/${id}`, { method: "DELETE" }),
  listRooms: (propertyId) => request(`/api/rooms?propertyId=${propertyId}`),
  createRoom: (payload) => request("/api/rooms", { method: "POST", body: payload }),
  deleteRoom: (id) => request(`/api/rooms/${id}`, { method: "DELETE" }),
  updateRoomStatus: (id, housekeepingStatus) =>
    request(`/api/rooms/${id}/status`, { method: "PATCH", body: { housekeepingStatus } }),
  uploadLogo: async (id, file) => {
    const formData = new FormData()
    formData.append("logo", file)
    const res = await fetch(`${API_BASE_URL}/api/properties/${id}/logo`, {
      method: "POST",
      credentials: "include",
      body: formData, // no Content-Type header — fetch sets the multipart boundary itself
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || "Upload failed.")
    return data
  },
  removeLogo: (id) => request(`/api/properties/${id}/logo`, { method: "DELETE" }),
  searchGuests: (search) => request(`/api/guests?search=${encodeURIComponent(search ?? "")}`),
  createGuest: (payload) => request("/api/guests", { method: "POST", body: payload }),
  listReservations: (propertyId, { status, search, from, to } = {}) => {
    const params = new URLSearchParams({ propertyId })
    if (status) params.set("status", status)
    if (search) params.set("search", search)
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    return request(`/api/reservations?${params.toString()}`)
  },
  getReservation: (id) => request(`/api/reservations/${id}`),
  createReservation: (payload) => request("/api/reservations", { method: "POST", body: payload }),
  cancelReservation: (id, reason) => request(`/api/reservations/${id}/cancel`, { method: "PATCH", body: { reason } }),
  checkInReservation: (id) => request(`/api/reservations/${id}/check-in`, { method: "PATCH" }),
  checkOutReservation: (id) => request(`/api/reservations/${id}/check-out`, { method: "PATCH" }),
}
