import { useState } from "react"
import { CloseIcon } from "./icons"

// Common hotel room amenities — clicking one adds it instantly. Not
// exhaustive; anything else goes through the free-text field below.
const DEFAULT_SUGGESTIONS = [
  "AC",
  "WiFi",
  "TV",
  "Mini Bar",
  "Balcony",
  "Sea View",
  "Room Service",
  "Safe",
  "Hair Dryer",
  "Iron",
  "Work Desk",
  "Bathtub",
  "Jacuzzi",
  "Heater",
]

// Chip-tag amenities picker: selected amenities render as removable tags,
// common ones are one-click "+ Label" suggestion buttons, and anything else
// goes through the text field (type + Enter, or the Add button). `value` is
// a plain string array — callers no longer need to split/join on commas.
export default function AmenitiesInput({ value = [], onChange, suggestions = DEFAULT_SUGGESTIONS, className = "" }) {
  const [customInput, setCustomInput] = useState("")

  const addAmenity = (amenity) => {
    const trimmed = amenity.trim()
    if (!trimmed || value.includes(trimmed)) return
    onChange([...value, trimmed])
  }

  const removeAmenity = (amenity) => {
    onChange(value.filter((a) => a !== amenity))
  }

  const submitCustom = () => {
    addAmenity(customInput)
    setCustomInput("")
  }

  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((amenity) => (
            <span
              key={amenity}
              className="flex items-center gap-1.5 rounded-md border border-accent bg-accent/10 py-1.5 pl-2.5 pr-1.5 text-xs font-medium text-foreground"
            >
              {amenity}
              <button
                type="button"
                onClick={() => removeAmenity(amenity)}
                aria-label={`Remove ${amenity}`}
                className="rounded p-0.5 text-muted transition hover:bg-danger/10 hover:text-danger"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {suggestions
          .filter((s) => !value.includes(s))
          .map((amenity) => (
            <button
              key={amenity}
              type="button"
              onClick={() => addAmenity(amenity)}
              className="rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-tertiary transition hover:border-border-hover hover:text-foreground"
            >
              + {amenity}
            </button>
          ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return
            e.preventDefault()
            submitCustom()
          }}
          placeholder="Other amenity…"
          className="w-full rounded-md border border-border bg-input-bg px-3.5 py-2 text-sm text-input-text placeholder-placeholder outline-none transition-colors hover:border-border-hover focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
        <button
          type="button"
          onClick={submitCustom}
          disabled={!customInput.trim()}
          className="shrink-0 rounded-md border border-border-strong px-3 text-sm font-medium text-tertiary transition hover:border-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Add
        </button>
      </div>
    </div>
  )
}
