import { TextInput } from "./FormControls"

// Digits-only text input — not a native <input type="number"> (that still
// lets through "e", "+", "-", "." and has spinner/scroll-wheel quirks).
// Filters keystrokes, paste, and composed input (IME) to digits only, while
// still letting OS shortcuts (Ctrl/Cmd+A, copy, etc.) through untouched.
export default function DigitsInput({ value, onChange, maxLength, ...props }) {
  return (
    <TextInput
      {...props}
      inputMode="numeric"
      value={value}
      maxLength={maxLength}
      onChange={(e) => onChange(e.target.value)}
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
        const digitsOnly = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, maxLength)
        onChange(digitsOnly)
      }}
    />
  )
}
