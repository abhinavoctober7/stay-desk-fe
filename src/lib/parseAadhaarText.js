// Best-effort field extraction from raw OCR text of an Aadhaar card. Aadhaar
// layouts aren't machine-readable in any structured way (no barcode/MRZ data
// is OCR'd here, just the printed text), so this is heuristic — it's meant
// to save re-typing on a clear scan, not to be authoritative. Every
// extracted field stays editable in the form afterward.

const BOILERPLATE_LINE = /government of india|unique identification|authority of india|आधार|भारत सरकार|year of birth|dob|male|female|download date/i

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

function extractName(lines) {
  for (const line of lines) {
    const cleaned = line.trim()
    if (cleaned.length < 3 || cleaned.length > 60) continue
    if (BOILERPLATE_LINE.test(cleaned)) continue
    if (/\d/.test(cleaned)) continue
    // Mostly letters/spaces (allows a middle dot or period for initials).
    if (!/^[A-Za-z][A-Za-z.\s]*$/.test(cleaned)) continue
    return cleaned.replace(/\s+/g, " ").trim()
  }
  return null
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
