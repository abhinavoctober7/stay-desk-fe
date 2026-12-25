import { TextInput } from "./FormControls"

// Digits-only Aadhaar number entry, displayed grouped as "1234 5678 9012"
// (same digits-in/formatted-display approach as PhoneInput) — `onChange`
// always receives the raw 12-digit string, never the spaced display value.
export default function AadhaarNumberInput({ value, onChange, maxLength = 12, placeholder = "Aadhaar number", className = "", ...props }) {
  const digits = String(value || "").replace(/\D/g, "").slice(0, maxLength)
  const formatted = digits.replace(/(\d{4})(?=\d)/g, "$1 ")

  return (
    <TextInput
      {...props}
      inputMode="numeric"
      value={formatted}
      placeholder={placeholder}
      maxLength={maxLength + 2} // digits + up to 2 group spaces
      className={className}
      onBeforeInput={(e) => {
        if (e.data && /\D/.test(e.data)) e.preventDefault()
      }}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return // let select-all/copy/paste/undo shortcuts through
        const allowed = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Home", "End"]
        if (allowed.includes(e.key)) return
        if (!/^\d$/.test(e.key)) e.preventDefault()
      }}
      onPaste={(e) => {
        e.preventDefault()
        onChange(e.clipboardData.getData("text").replace(/\D/g, "").slice(0, maxLength))
      }}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, maxLength))}
    />
  )
}
