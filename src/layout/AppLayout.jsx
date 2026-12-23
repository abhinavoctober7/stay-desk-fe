import { Suspense, useState } from "react"
import { Outlet } from "react-router-dom"
import Header from "../components/Header"
import HeaderUser from "../components/HeaderUser"
import Sidebar from "../components/Sidebar"
import RouteLoading from "../components/RouteLoading"
import { ChevronRightIcon } from "../components/icons"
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

        {/* Only rendered while hidden — Sidebar itself owns the "hide"
            button (right-aligned, just above the property switcher). */}
        {!sidebarOpen && (
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Show sidebar"
            className="absolute bottom-[122px] left-2 z-10 flex h-7 w-7 items-center justify-center rounded-md border border-border bg-nav-surface text-muted transition hover:bg-white/5 hover:text-foreground"
          >
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </button>
        )}

        <div className="flex min-h-0 flex-1">
          {sidebarOpen && <Sidebar onHide={() => setSidebarOpen(false)} className="bg-background" />}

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
