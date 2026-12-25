import { Suspense, useState } from "react"
import { Outlet } from "react-router-dom"
import Header from "../components/Header"
import HeaderUser from "../components/HeaderUser"
import Sidebar from "../components/Sidebar"
import RouteLoading from "../components/RouteLoading"
import { PropertyProvider } from "../lib/PropertyContext"

// Shared chrome for the authenticated app: a top header plus a fixed-height
// sidebar that stays put while the main content scrolls. The Outlet's own
// Suspense boundary (rather than one wrapping this whole layout) means a
// lazy page chunk loading only shimmers the content area — the sidebar and
// header never unmount while switching modules.
export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <PropertyProvider>
      <div className="relative flex h-screen flex-col bg-background text-foreground">
        <Header actions={<HeaderUser />} className="bg-background" />

        <div className="flex min-h-0 flex-1">
          <Sidebar
            collapsed={!sidebarOpen}
            onHide={() => setSidebarOpen(false)}
            onShow={() => setSidebarOpen(true)}
            className="bg-background"
          />

          <main className="flex-1 overflow-y-auto bg-background px-6 py-6">
            <Suspense fallback={<RouteLoading />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </PropertyProvider>
  )
}
