// Reusable form validators. Each rule takes a value and returns an error string
// (or null if valid). Empty values pass every rule except `required`, so format
// rules don't fire on optional, untouched fields.
//
// Usage in a field config:
//   { name: "contact.email", required: true, rules: ["email"] }
//   { name: "bio", rules: ["maxLength:280"] }

import { getPath } from "./objectPath"

const isEmpty = (v) => v == null || String(v).trim() === ""
const digits = (v) => String(v ?? "").replace(/\D/g, "")

export const patterns = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^\+?\d{7,15}$/, // international, loosely validated
  slug: /^[a-z0-9]+(-[a-z0-9]+)*$/, // lowercase, numbers, single hyphens
  url: /^https?:\/\/.+/i,
  alpha: /^[A-Za-z\s]+$/,
  alphanumeric: /^[A-Za-z0-9]+$/,
  hexColor: /^#[0-9a-fA-F]{6}$/,
  gstin: /^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}[1-9A-Za-z]{1}Z[0-9A-Za-z]{1}$/,
  invoicePrefix: /^[A-Za-z0-9-]+$/, // e.g. "INV-" — letters, numbers, hyphens only
}

// Simple (no-arg) rules.
const RULES = {
  required: (v) => (isEmpty(v) ? "This field is required." : null),
  email: (v) => (isEmpty(v) || patterns.email.test(v) ? null : "Enter a valid email address."),
  phone: (v) => (isEmpty(v) || patterns.phone.test(digits(v)) ? null : "Enter a valid phone number."),
  slug: (v) => (isEmpty(v) || patterns.slug.test(v) ? null : "Lowercase letters, numbers and hyphens only."),
  url: (v) => (isEmpty(v) || patterns.url.test(v) ? null : "Enter a valid URL (https://…)."),
  numeric: (v) => (isEmpty(v) || /^\d+$/.test(String(v)) ? null : "Enter digits only."),
  alpha: (v) => (isEmpty(v) || patterns.alpha.test(v) ? null : "Letters only."),
  alphanumeric: (v) => (isEmpty(v) || patterns.alphanumeric.test(v) ? null : "Letters and numbers only."),
  hexColor: (v) => (isEmpty(v) || patterns.hexColor.test(v) ? null : "Enter a valid color (e.g. #D97757)."),
  gstin: (v) => (isEmpty(v) || patterns.gstin.test(v) ? null : "Enter a valid 15-character GSTIN."),
  invoicePrefix: (v) =>
    isEmpty(v) || patterns.invoicePrefix.test(v) ? null : "Letters, numbers and hyphens only.",
}

// Parametrized rules — written as "name:arg", e.g. "minLength:3", "max:100".
const PARAM_RULES = {
  minLength: (n) => (v) => (isEmpty(v) || String(v).length >= +n ? null : `Must be at least ${n} characters.`),
  maxLength: (n) => (v) => (isEmpty(v) || String(v).length <= +n ? null : `Must be at most ${n} characters.`),
  min: (n) => (v) => (isEmpty(v) || Number(v) >= +n ? null : `Must be at least ${n}.`),
  max: (n) => (v) => (isEmpty(v) || Number(v) <= +n ? null : `Must be at most ${n}.`),
  length: (n) => (v) => (isEmpty(v) || String(v).length === +n ? null : `Must be exactly ${n} characters.`),
}

// Turn a rule (string name, "name:arg", or a custom function) into a validator.
function resolveRule(rule) {
  if (typeof rule === "function") return rule
  const [name, arg] = String(rule).split(":")
  if (PARAM_RULES[name]) return PARAM_RULES[name](arg)
  return RULES[name] || (() => null)
}

// Validate a single value against an ordered list of rules; returns the first
// error message, or null if all pass.
export function validateValue(value, rules = []) {
  for (const rule of rules) {
    const error = resolveRule(rule)(value)
    if (error) return error
  }
  return null
}

// All rules for a field: an implicit "required" (from `field.required`) followed
// by any explicit `field.rules`.
function fieldRules(field) {
  const rules = [...(field.rules || [])]
  if (field.required && !rules.includes("required")) rules.unshift("required")
  return rules
}

// Validate every field in a Form config against `values`. Returns a map of
// { "dot.path": "error message" } for fields that failed.
export function validateForm(config, values) {
  const errors = {}
  for (const section of config.sections || []) {
    for (const field of section.fields || []) {
      const error = validateValue(getPath(values, field.name), fieldRules(field))
      if (error) errors[field.name] = error
    }
  }
  return errors
}
