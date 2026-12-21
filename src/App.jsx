import { Routes, Route } from "react-router-dom"
import AppLayout from "./layout/AppLayout"
import RequireAuth from "./components/RequireAuth"
import Dashboard from "./pages/Dashboard"
import RoomStatus from "./pages/RoomStatus"
import StayCalendar from "./pages/StayCalendar"
import Reservations from "./pages/Reservations"
import GuestCheckInOut from "./pages/GuestCheckInOut"
import Billing from "./pages/Billing"
import UsersRoles from "./pages/UsersRoles"
import PropertySettings from "./pages/PropertySettings"
import TenantRegister from "./pages/auth/TenantRegister"
import Login from "./pages/auth/Login"

export default function App() {
  return (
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
        <Route path="/guest-check-in-out" element={<GuestCheckInOut />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/users-roles" element={<UsersRoles />} />
        <Route path="/property-settings" element={<PropertySettings />} />
      </Route>
    </Routes>
  )
}
