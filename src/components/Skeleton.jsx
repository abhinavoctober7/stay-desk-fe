// Shimmering placeholder block — the building piece for per-page loading
// states (see *Skeleton components in the pages that fetch on mount).
export default function Skeleton({ className = "" }) {
  return <div className={`skeleton-shimmer rounded-md ${className}`} />
}
