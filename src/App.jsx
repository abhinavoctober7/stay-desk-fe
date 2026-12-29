import { lazy, Suspense } from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import AppLayout from "./layout/AppLayout"
import RequireAuth from "./components/RequireAuth"
import RouteLoading from "./components/RouteLoading"

// Each page is its own chunk — React.lazy() + Suspense (below, and inside
// AppLayout around the Outlet) means navigating in only downloads the
// module for the page being visited, not every module up front.
const Dashboard = lazy(() => import("./pages/Dashboard"))
const RoomStatus = lazy(() => import("./pages/RoomStatus"))
const StayCalendar = lazy(() => import("./pages/StayCalendar"))
const Reservations = lazy(() => import("./pages/Reservations"))
const BookingDetail = lazy(() => import("./pages/BookingDetail"))
const GuestCheckInOut = lazy(() => import("./pages/GuestCheckInOut"))
const Billing = lazy(() => import("./pages/Billing"))
const UsersRoles = lazy(() => import("./pages/UsersRoles"))
const PropertySettings = lazy(() => import("./pages/PropertySettings"))
const TenantRegister = lazy(() => import("./pages/auth/TenantRegister"))
const Login = lazy(() => import("./pages/auth/Login"))

export default function App() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/register" element={<TenantRegister />} />
        <Route path="/login" element={<Login />} />

        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/room-status" element={<RoomStatus />} />
          <Route path="/stay-calendar" element={<StayCalendar />} />
          <Route path="/reservations" element={<Reservations />} />
          <Route path="/reservations/:id" element={<BookingDetail />} />
          <Route path="/guest-check-in-out" element={<GuestCheckInOut />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/users-roles" element={<UsersRoles />} />
          <Route path="/property-settings" element={<Navigate to="/property-settings/details" replace />} />
          <Route path="/property-settings/:section" element={<PropertySettings />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
