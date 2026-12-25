// Themed form primitives — see THEME.md §4 "Inputs / textarea / select".
import SectionHeading from "./SectionHeading"

// NOTE: this already includes `w-full`. If you need a non-full-width
// TextInput/TextArea, size it via a wrapper `<div>` (e.g. `<div className="w-28">`),
// not by passing a conflicting width class (`flex-1`, `w-28`, ...) through
// `className` — both set the same CSS property and the cascade winner is
// unpredictable. This bit us once in the Tax Configuration rows; see git
// history for the fix.
const baseField =
  "w-full rounded-md border border-border bg-input-bg px-3.5 py-2.5 text-[15px] font-medium tracking-[0.01em] text-input-text placeholder-placeholder placeholder:font-normal outline-none transition-colors hover:border-border-hover focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-40"

// Label + helper wrapper around any control. Shows `error` (red) in place of the
// hint when present.
export function Field({ label, htmlFor, hint, error, required = false, className = "", children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-label">
          {label}
          {required && (
            <>
              <span className="ml-0.5 text-accent">*</span>
              <span className="ml-1.5 text-[10px] font-medium uppercase tracking-wide text-muted">
                Required
              </span>
            </>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  )
}

export function TextInput({ className = "", ...props }) {
  return <input className={`${baseField} ${className}`} {...props} />
}

// A `TextInput` (always `type="number"`) with a fixed ₹ prefix — for any
// rupee-amount field (room rate, advance paid, etc.). `!pl-7` is required
// (not just `pl-7`) to reliably win over `baseField`'s own `px-3.5` — see
// the cascade-conflict note above.
export function CurrencyInput({ className = "", ...props }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] font-medium text-tertiary">
        ₹
      </span>
      <input type="number" className={`${baseField} !pl-7 ${className}`} {...props} />
    </div>
  )
}

export function TextArea({ className = "", rows = 3, ...props }) {
  return <textarea rows={rows} className={`${baseField} resize-y ${className}`} {...props} />
}

// Checkbox chip used for boolean settings. Lights up in coral when selected.
export function Toggle({ label, checked, onChange, name }) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm transition ${
        checked
          ? "border-accent bg-accent/10 text-foreground"
          : "border-border bg-surface-2 text-tertiary hover:border-border-hover"
      }`}
    >
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 shrink-0 accent-accent"
      />
      <span className="select-none">{label}</span>
    </label>
  )
}

// A grouped section: heading (title + description) on top, fields below. Sits
// inside a `divide-y` container so sections are cleanly separated.
export function Section({ title, description, children }) {
  return (
    <section className="px-6 py-7 lg:px-8">
      {title && <SectionHeading title={title} meta={description} className="mb-5" />}
      {children}
    </section>
  )
}
