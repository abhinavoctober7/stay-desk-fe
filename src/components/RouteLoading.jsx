import Skeleton from "./Skeleton"

// Suspense fallback for a lazy-loaded route chunk — shown only for the brief
// window before the page's code downloads. Generic because we don't know
// which page is loading yet; once it mounts, pages with their own data
// fetch (Reservations, RoomStatus, PropertySettings) take over with a
// skeleton shaped like their actual layout.
export default function RouteLoading() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}
