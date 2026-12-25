import { useEffect, useRef, useState } from "react"
import { TextInput, TextArea } from "./FormControls"
import SecondaryButton from "./SecondaryButton"
import ErrorMessage from "./ErrorMessage"
import Spinner from "./Spinner"
import AadhaarScanInput from "./AadhaarScanInput"
import { useLazySearchGuestsQuery, useCreateGuestMutation } from "../store/apiSlice"

// Search-or-create guest picker — PRD.md §4.4 "Capture guest information and
// contact details". Reusable wherever a reservation (or, later, Guest
// Check-in/Out) needs to attach a guest: type to search existing guests by
// name/phone/email, or fill in the inline form to create a new one.
// `value` is the selected guest object ({_id, name, phone, email}) or null.
export default function GuestPicker({ value, onSelect }) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newGuest, setNewGuest] = useState({ name: "", phone: "", email: "", aadhaarNumber: "", address: "" })
  const [idScanFile, setIdScanFile] = useState(null)
  const [error, setError] = useState("")
  const rootRef = useRef(null)
  const [searchGuests, { isFetching: searching }] = useLazySearchGuestsQuery()
  const [createGuest, { isLoading: submittingGuest }] = useCreateGuestMutation()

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

  const handleCreate = async () => {
    setError("")
    if (!newGuest.name || newGuest.name.trim().length < 2) {
      setError("Enter a valid guest name.")
      return
    }
    try {
      // A scan file means the request has to go as multipart form data (not
      // JSON) — fetchBaseQuery detects a FormData body and lets the browser
      // set the multipart content-type/boundary itself.
      let body = newGuest
      if (idScanFile) {
        body = new FormData()
        Object.entries(newGuest).forEach(([key, value]) => body.append(key, value))
        body.append("idScan", idScanFile)
      }
      const { guest } = await createGuest(body).unwrap()
      onSelect(guest)
      setCreating(false)
      setOpen(false)
      setNewGuest({ name: "", phone: "", email: "", aadhaarNumber: "", address: "" })
      setIdScanFile(null)
      setQuery("")
    } catch (err) {
      setError(err.message)
    }
  }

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
          {!creating ? (
            <>
              <div className="max-h-48 overflow-y-auto p-1">
                {searching && <p className="px-3 py-2 text-sm text-muted">Searching…</p>}
                {!searching && query.trim().length >= 2 && results.length === 0 && (
                  <p className="px-3 py-2 text-sm text-muted">No matching guests.</p>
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
              <button
                type="button"
                onClick={() => {
                  if (query.trim().length >= 2) setNewGuest((g) => ({ ...g, name: query.trim() }))
                  setCreating(true)
                }}
                className="w-full border-t border-border px-3 py-2.5 text-left text-sm font-medium text-accent hover:bg-white/5"
              >
                + Add new guest
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2 p-3">
              <TextInput
                placeholder="Guest name"
                value={newGuest.name}
                onChange={(e) => setNewGuest((g) => ({ ...g, name: e.target.value }))}
              />
              <TextInput
                placeholder="Phone (optional)"
                value={newGuest.phone}
                onChange={(e) => setNewGuest((g) => ({ ...g, phone: e.target.value }))}
              />
              <TextInput
                placeholder="Email (optional)"
                value={newGuest.email}
                onChange={(e) => setNewGuest((g) => ({ ...g, email: e.target.value }))}
              />

              <AadhaarScanInput
                onFileChange={setIdScanFile}
                onExtracted={(fields) =>
                  setNewGuest((g) => ({
                    ...g,
                    name: fields.name || g.name,
                    phone: fields.phone || g.phone,
                    aadhaarNumber: fields.aadhaarNumber || g.aadhaarNumber,
                    address: fields.address || g.address,
                  }))
                }
              />
              <TextInput
                placeholder="Aadhaar number (optional)"
                value={newGuest.aadhaarNumber}
                onChange={(e) => setNewGuest((g) => ({ ...g, aadhaarNumber: e.target.value }))}
              />
              <TextArea
                rows={2}
                placeholder="Address (optional)"
                value={newGuest.address}
                onChange={(e) => setNewGuest((g) => ({ ...g, address: e.target.value }))}
              />

              {error && <ErrorMessage message={error} />}
              <div className="flex gap-2">
                <SecondaryButton type="button" onClick={() => { setCreating(false); setError("") }}>
                  Back
                </SecondaryButton>
                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={submittingGuest}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submittingGuest ? <Spinner className="h-5 w-5" /> : "Create & Select"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
