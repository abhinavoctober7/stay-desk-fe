// Formatted phone entry: fixed "+91" prefix, digits grouped as "90482-39489".
// `large` is the prominent, bold/wide-tracking style for the login/register
// phone step (its own focal field) — everywhere else (a regular field among
// several others, e.g. Property Settings' Contact Phone) stays regular-sized
// like every other text input (THEME.md §4 "Inputs").
export default function PhoneInput({
  value,
  onChange,
  prefix = "+91",
  maxLength = 10,
  placeholder = "Phone number",
  large = false,
  error = false,
}) {
  const digits = String(value || "").replace(/\D/g, "").slice(0, maxLength)
  const formatted = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits

  const handleChange = (e) => {
    onChange(e.target.value.replace(/\D/g, "").slice(0, maxLength))
  }

  return (
    <div
      className={`flex items-center rounded-md border border-border bg-input-bg transition-colors hover:border-border-hover focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/30 ${
        error ? "!border-danger focus-within:!border-danger focus-within:!ring-danger/30" : ""
      }`}
    >
      <span className="pl-3.5 text-[15px] font-medium text-foreground">{prefix}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="tel"
        value={formatted}
        placeholder={placeholder}
        maxLength={maxLength + 1} // digits + hyphen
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
        onChange={handleChange}
        className={`w-full bg-transparent px-3 py-2.5 text-foreground placeholder-placeholder outline-none placeholder:font-normal placeholder:tracking-normal ${
          large ? "text-xl font-bold tracking-[0.1em]" : "text-[15px] font-medium tracking-[0.01em]"
        }`}
      />
    </div>
  )
}
