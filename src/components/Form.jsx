import { Field, TextInput, TextArea, Toggle, Section } from "./FormControls"
import PhoneInput from "./PhoneInput"
import DigitsInput from "./DigitsInput"
import Dropdown from "./Dropdown"
import { getPath, setPath } from "../lib/objectPath"
import { timeOptions } from "../lib/time"

export { setPath }

const COLS = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" }
const COLSPAN = { 2: "sm:col-span-2", 3: "sm:col-span-3", full: "col-span-full" }
const ERROR_CLASS = "!border-danger focus:!border-danger focus:!ring-danger/30"
const TIME_OPTIONS = timeOptions(15)

// Renders a single field's control from its config.
function renderControl(field, values, onChange, hasError) {
  const value = getPath(values, field.name) ?? ""
  const common = {
    id: field.name,
    placeholder: field.placeholder,
    value,
    onChange: (e) => onChange(field.name, e.target.value),
    className: hasError ? ERROR_CLASS : "",
  }

  if (field.type === "textarea") return <TextArea {...common} rows={field.rows} />
  if (field.type === "phone") {
    return <PhoneInput value={value} onChange={(v) => onChange(field.name, v)} placeholder={field.placeholder} />
  }
  // Custom dropdown (THEME.md §4) — never native <select>/<input type="time">
  // browser chrome, which clashes with the dark theme.
  if (field.type === "time") {
    return (
      <Dropdown
        value={value}
        onChange={(v) => onChange(field.name, v)}
        options={TIME_OPTIONS}
        placeholder={field.placeholder || "Select time"}
        placement="top"
        error={hasError}
        clearable={field.clearable}
      />
    )
  }
  // Hex color swatch + text input — no native <input type="color"> (its own
  // trigger swatch is fine, but the OS picker it opens can't be themed, and
  // a plain hex text field keeps this consistent with every other input).
  if (field.type === "color") {
    const isValidHex = /^#[0-9a-fA-F]{6}$/.test(value)
    return (
      <div className="flex items-center gap-3">
        <span
          className="h-10 w-10 shrink-0 rounded-md border border-border"
          style={{ backgroundColor: isValidHex ? value : "transparent" }}
        />
        <div className="min-w-0 flex-1">
          <TextInput {...common} placeholder={field.placeholder || "#D97757"} />
        </div>
      </div>
    )
  }
  if (field.type === "select") {
    return (
      <Dropdown
        value={value}
        onChange={(v) => onChange(field.name, v)}
        options={field.options ?? []}
        placeholder={field.placeholder || "Select…"}
        placement={field.placement || "bottom"}
        error={hasError}
        searchable={field.searchable}
        clearable={field.clearable}
      />
    )
  }
  // Digits-only text input (not a native <input type="number"> — that still
  // lets through "e", "+", "-", "." and has spinner/scroll-wheel quirks).
  if (field.type === "digits") {
    return <DigitsInput {...common} maxLength={field.maxLength} onChange={(v) => onChange(field.name, v)} />
  }
  return (
    <TextInput {...common} type={field.type ?? "text"} min={field.min} maxLength={field.maxLength} autoComplete={field.autoComplete} />
  )
}

// Config-driven form body. Pass a JSON `config` (sections + fields), the current
// `values`, an `onChange(path, value)` handler, and an optional `errors` map
// ({ "dot.path": "message" }). Render this inside a <form> with your own submit.
export default function Form({ config, values, onChange, errors = {}, footer, className = "" }) {
  return (
    <div className={`divide-y divide-border overflow-hidden rounded-lg border border-border bg-background ${className}`}>
      {config.sections.map((section, index) => {
        const inputs = section.fields.filter((f) => f.type !== "toggle")
        const toggles = section.fields.filter((f) => f.type === "toggle")
        const toggleCols = COLS[Math.min(toggles.length, 4)] ?? COLS[2]
        return (
          <Section key={section.title || index} title={section.title} description={section.description}>
            {inputs.length > 0 && (
              <div className={`grid gap-4 ${COLS[section.columns] ?? COLS[2]}`}>
                {inputs.map((field) => (
                  <Field
                    key={field.name}
                    label={field.label}
                    htmlFor={field.name}
                    required={field.required}
                    hint={field.hint}
                    error={errors[field.name]}
                    className={COLSPAN[field.colSpan] ?? ""}
                  >
                    {renderControl(field, values, onChange, Boolean(errors[field.name]))}
                  </Field>
                ))}
              </div>
            )}
            {toggles.length > 0 && (
              <div className={`grid gap-4 ${toggleCols} ${inputs.length > 0 ? "mt-4" : ""}`}>
                {toggles.map((field) => (
                  <Toggle
                    key={field.name}
                    name={field.name}
                    label={field.label}
                    checked={Boolean(getPath(values, field.name))}
                    onChange={(e) => onChange(field.name, e.target.checked)}
                  />
                ))}
              </div>
            )}
          </Section>
        )
      })}
      {footer && <div className="px-6 py-4 lg:px-8">{footer}</div>}
    </div>
  )
}
