import Header from "../components/Header"

// Shell for pre-authentication pages (tenant registration, login, …): the same
// Header used inside the authenticated app, then centered content below.
export default function AuthLayout({ children, maxWidth = "max-w-sm" }) {
  return (
    <div className="flex min-h-screen flex-col bg-nav-surface">
      <Header />
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className={`w-full ${maxWidth}`}>{children}</div>
      </div>
    </div>
  )
}
