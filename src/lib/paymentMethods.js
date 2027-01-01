// Booking payment ledger methods — must match booking.controller.js's
// PAYMENT_METHODS enum. Shared by PaymentSummary's display labels and
// CheckOutModal's Add Payment method picker, so the two can't drift.
export const PAYMENT_METHOD_OPTIONS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
]

export const PAYMENT_METHOD_LABELS = Object.fromEntries(PAYMENT_METHOD_OPTIONS.map((o) => [o.value, o.label]))
