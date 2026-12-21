import { LockIcon } from "./icons"

// "Secure access" footer with hairline dividers and a lock icon.
export default function SecureFooter() {
  return (
    <div className="mt-8 flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <span className="flex items-center gap-1.5 text-xs text-muted">
        <LockIcon className="h-3.5 w-3.5" />
        Secure access · Authorized staff only
      </span>
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}
