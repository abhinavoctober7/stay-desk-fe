// Best-effort field extraction from raw OCR text of an Aadhaar card. Aadhaar
// layouts aren't machine-readable in any structured way (no barcode/MRZ data
// is OCR'd here, just the printed text), so this is heuristic — it's meant
// to save re-typing on a clear scan, not to be authoritative. Every
// extracted field stays editable in the form afterward.
//
// Real cards are bilingual (Hindi name/boilerplate printed alongside the
// English text) and English-only OCR (tesseract.js 'eng') often turns the
// Hindi lines into alphabetic-looking garbage rather than failing cleanly —
// so picking "the first line that looks like a name" isn't reliable enough.
// Name extraction instead anchors on the DOB/Gender line, which sits
// directly below the printed English name on every Aadhaar layout (front
// side) regardless of whatever noise OCR produced above it.

const BOILERPLATE_LINE =
  /\bgovernment\b|\bindia\b|unique identification|\bauthority\b|आधार|भारत सरकार|year of birth|\bdob\b|\bmale\b|\bfemale\b|\btransgender\b|download date|enrollment|\bvid\b|issue date|digitally signed/i

const DOB_LINE = /\bdob\b|date of birth|year of birth/i
const GENDER_LINE = /\bmale\b|\bfemale\b|\btransgender\b/i

const AADHAAR_NUMBER_PATTERN = /\b\d{4}\s?\d{4}\s?\d{4}\b/
const MOBILE_PATTERN = /\b[6-9]\d{9}\b/
const PINCODE_PATTERN = /\b\d{6}\b/

function extractAadhaarNumber(text) {
  const match = text.match(AADHAAR_NUMBER_PATTERN)
  return match ? match[0].replace(/\s/g, "") : null
}

// Aadhaar cards don't print the linked mobile number — this only catches
// the rare case where one appears elsewhere on the scan (e.g. handwritten).
// Excludes any 10-digit run that's actually a slice of the 12-digit Aadhaar
// number itself.
function extractPhone(text, aadhaarNumber) {
  const candidates = text.match(new RegExp(MOBILE_PATTERN, "g")) ?? []
  const match = candidates.find((candidate) => !aadhaarNumber || !aadhaarNumber.includes(candidate))
  return match ?? null
}

function looksLikeName(line) {
  const cleaned = line.trim()
  if (cleaned.length < 3 || cleaned.length > 60) return false
  if (BOILERPLATE_LINE.test(cleaned)) return false
  if (/\d/.test(cleaned)) return false
  // Mostly letters/spaces (allows a middle dot or period for initials).
  return /^[A-Za-z][A-Za-z.\s]*$/.test(cleaned)
}

function extractName(lines) {
  const anchorIndex = lines.findIndex((line) => DOB_LINE.test(line) || GENDER_LINE.test(line))

  // Scan upward from the DOB/Gender line (checking the 3 lines above it) —
  // the real name is almost always immediately above, with at most a
  // garbled Hindi-name line in between.
  if (anchorIndex > 0) {
    for (let i = anchorIndex - 1; i >= 0 && i >= anchorIndex - 3; i--) {
      if (looksLikeName(lines[i])) return lines[i].trim().replace(/\s+/g, " ")
    }
  }

  // No usable anchor (e.g. a back-side scan, or DOB/Gender didn't OCR
  // cleanly) — fall back to the best name-shaped line anywhere, preferring
  // one with 2+ words (a full name) over a stray single-word match.
  const candidates = lines.filter(looksLikeName)
  const best = candidates.find((line) => line.trim().split(/\s+/).length >= 2) ?? candidates[0]
  return best ? best.trim().replace(/\s+/g, " ") : null
}

function extractAddress(text) {
  const addressLabelMatch = text.match(/address[:\s]/i)
  if (!addressLabelMatch) return null

  const afterLabel = text.slice(addressLabelMatch.index + addressLabelMatch[0].length)
  const pinMatch = afterLabel.match(PINCODE_PATTERN)
  const endIndex = pinMatch ? pinMatch.index + pinMatch[0].length : Math.min(afterLabel.length, 200)

  return afterLabel
    .slice(0, endIndex)
    .replace(/\s*\n\s*/g, ", ")
    .replace(/,\s*,/g, ",")
    .replace(/\s+/g, " ")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .trim() || null
}

export function parseAadhaarText(rawText) {
  const text = String(rawText ?? "")
  const lines = text.split("\n").filter(Boolean)

  const aadhaarNumber = extractAadhaarNumber(text)
  return {
    aadhaarNumber,
    phone: extractPhone(text, aadhaarNumber),
    name: extractName(lines),
    address: extractAddress(text),
  }
}
