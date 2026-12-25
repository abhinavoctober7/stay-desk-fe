import { useEffect, useRef, useState } from "react"
import { TextInput } from "./FormControls"
import { useLazySearchGuestsQuery } from "../store/apiSlice"

// Search-and-select guest picker — PRD.md §4.4 "Capture guest information
// and contact details". Reusable wherever a reservation (or, later, Guest
// Check-in/Out) needs to attach a guest: type to search existing guests by
// name/phone/email. Creating a brand-new guest is a separate, always-visible
// section next to this picker (see CreateReservationModal's "New Guest"
// block) rather than a nested mode here.
// `value` is the selected guest object ({_id, name, phone, email}) or null.
export default function GuestPicker({ value, onSelect }) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const [searchGuests, { isFetching: searching }] = useLazySearchGuestsQuery()

  useEffect(() => {
    if (!open) return
    function handlePointerDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener("mousedown", handlePointerDown)
    return () => document.removeEventListener("mousedown", handlePointerDown)
  }, [open])

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([])
      return
    }
    const handle = setTimeout(() => {
      searchGuests(query.trim())
        .unwrap()
        .then((data) => setResults(data.guests))
        .catch(() => setResults([]))
    }, 300)
    return () => clearTimeout(handle)
  }, [query, open, searchGuests])

  if (value) {
    return (
      <div className="flex items-center justify-between rounded-md border border-border bg-nav-surface px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{value.name}</p>
          <p className="truncate text-xs text-muted">{[value.phone, value.email].filter(Boolean).join(" · ") || "No contact details"}</p>
        </div>
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="shrink-0 text-xs font-medium text-accent hover:text-accent-hover"
        >
          Change
        </button>
      </div>
    )
  }

  return (
    <div ref={rootRef} className="relative">
      <TextInput
        placeholder="Search guest by name or phone…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
      />

      {open && (
        <div className="absolute left-0 right-0 z-10 mt-1.5 overflow-hidden rounded-md border border-border bg-nav-surface shadow-lg shadow-black/40">
          <div className="max-h-48 overflow-y-auto p-1">
            {searching && <p className="px-3 py-2 text-sm text-muted">Searching…</p>}
            {!searching && query.trim().length >= 2 && results.length === 0 && (
              <p className="px-3 py-2 text-sm text-muted">No matching guests.</p>
            )}
            {!searching && query.trim().length < 2 && (
              <p className="px-3 py-2 text-sm text-muted">Type at least 2 characters to search.</p>
            )}
            {!searching &&
              results.map((guest) => (
                <button
                  key={guest._id}
                  type="button"
                  onClick={() => {
                    onSelect(guest)
                    setOpen(false)
                    setQuery("")
                  }}
                  className="flex w-full flex-col items-start rounded-md px-3 py-2 text-left text-sm text-tertiary transition-colors hover:bg-white/5 hover:text-foreground"
                >
                  <span className="font-medium text-foreground">{guest.name}</span>
                  <span className="text-xs text-muted">{[guest.phone, guest.email].filter(Boolean).join(" · ")}</span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
