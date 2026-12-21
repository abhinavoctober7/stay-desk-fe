import { useState } from "react"

// Shared "add row / delete row" boilerplate for the Property Settings
// immediate-persist cards (Room Types, Rooms — each add/delete hits the API
// right away, unlike Tax Configuration which is bundled into the page's
// single Save). Wraps the create/remove call with loading + row-level error
// state. `createFn`/`removeFn` are expected to be RTK Query mutation
// triggers (`.unwrap()`ed) — their own tag invalidation refetches the list,
// so this hook doesn't need to know how to reload anything itself.
export function useCrudList() {
  const [adding, setAdding] = useState(false)
  const [rowError, setRowError] = useState("")
  const [deletingId, setDeletingId] = useState(null)

  // `validate()` returns an error string to block the add (e.g. missing
  // required field), or null/undefined to proceed.
  async function handleAdd(validate, createFn) {
    setRowError("")
    const validationError = validate?.()
    if (validationError) {
      setRowError(validationError)
      return false
    }
    setAdding(true)
    try {
      await createFn()
      return true
    } catch (err) {
      setRowError(err.message)
      return false
    } finally {
      setAdding(false)
    }
  }

  async function handleDelete(id, removeFn) {
    setRowError("")
    setDeletingId(id)
    try {
      await removeFn()
    } catch (err) {
      setRowError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  return { adding, rowError, deletingId, handleAdd, handleDelete }
}
