import { useState } from "react"

// Shared "add row / delete row" boilerplate for the Property Settings
// immediate-persist cards (Room Types, Rooms — each add/delete hits the API
// right away, unlike Tax Configuration which is bundled into the page's
// single Save). Wraps the create/remove call with loading + row-level error
// state, calling `onChanged` after either succeeds so the parent can refetch.
export function useCrudList({ onChanged }) {
  const [adding, setAdding] = useState(false)
  const [rowError, setRowError] = useState("")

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
      await onChanged()
      return true
    } catch (err) {
      setRowError(err.message)
      return false
    } finally {
      setAdding(false)
    }
  }

  async function handleDelete(removeFn) {
    setRowError("")
    try {
      await removeFn()
      await onChanged()
    } catch (err) {
      setRowError(err.message)
    }
  }

  return { adding, rowError, handleAdd, handleDelete }
}
