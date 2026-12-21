import { Outlet } from "react-router-dom"
import Header from "../components/Header"
import HeaderUser from "../components/HeaderUser"
import Sidebar from "../components/Sidebar"
import { PropertyProvider } from "../lib/PropertyContext"

// Shared chrome for the authenticated app: a top header plus a fixed-height
// sidebar that stays put while the main content scrolls.
export default function AppLayout() {
  return (
    <PropertyProvider>
      <div className="flex h-screen flex-col bg-background text-foreground">
        <Header actions={<HeaderUser />} className="bg-background" />
        <div className="flex min-h-0 flex-1">
          <Sidebar className="bg-background" />
          <main className="flex-1 overflow-y-auto bg-background px-6 py-6">
            <Outlet />
          </main>
        </div>
      </div>
    </PropertyProvider>
  )
}
