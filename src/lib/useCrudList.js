import { useState } from "react"

// Shared "delete row" boilerplate for the Property Settings immediate-persist
// cards (Room Types, Rooms — each delete hits the API right away, unlike Tax
// Configuration which is bundled into the page's single Save). `removeFn` is
// expected to be an RTK Query mutation trigger (`.unwrap()`ed) — its own tag
// invalidation refetches the list, and a rejection already surfaces via the
// global toast middleware, so this hook only tracks per-row loading state.
export function useCrudList() {
  const [deletingId, setDeletingId] = useState(null)

  async function handleDelete(id, removeFn) {
    setDeletingId(id)
    try {
      await removeFn()
    } catch {
      // handled by toastMiddleware
    } finally {
      setDeletingId(null)
    }
  }

  return { deletingId, handleDelete }
}
