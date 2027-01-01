import { PAYMENT_METHOD_LABELS } from "../lib/paymentMethods"

function formatDateTime(value) {
  if (!value) return null
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
}

// Read-only payment ledger — room charges, GST split, any charges/discounts,
// total, amount paid, balance due, and payment history. Shared by Booking
// Detail and the Check-In/Check-Out detail view so this math/rendering can't
// drift between the two places a booking's payment state is shown.
export default function PaymentSummary({ booking }) {
  const charges = booking.charges ?? []
  const discounts = booking.discounts ?? []
  const payments = booking.payments ?? []
  const amountPaid = booking.advancePaid + payments.reduce((sum, p) => sum + p.amount, 0)

  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-border bg-nav-surface px-3.5 py-3 text-sm">
      <p className="mb-0.5 text-xs font-medium uppercase tracking-wide text-muted">Payment Summary</p>

      <div className="flex justify-between text-tertiary">
        <span>Room Charges</span>
        <span>₹{booking.pricing.subtotal.toLocaleString("en-IN")}</span>
      </div>
      {/* GST on room rent (SAC 996311) — 5% at/below ₹7,500/night, 18%
          above, decided per room per night (booking.controller.js
          computePricing). Hidden only for the rare booking with no
          taxable rent at all. */}
      {booking.pricing.taxAmount > 0 && (
        <>
          <div className="flex justify-between text-tertiary">
            <span>CGST</span>
            <span>₹{(booking.pricing.taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between text-tertiary">
            <span>SGST</span>
            <span>₹{(booking.pricing.taxAmount / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
          </div>
        </>
      )}
      {charges.map((charge, i) => (
        <div key={`charge-${i}`} className="flex justify-between text-tertiary">
          <span>{charge.label}</span>
          <span>+₹{charge.amount.toLocaleString("en-IN")}</span>
        </div>
      ))}
      {discounts.map((discount, i) => (
        <div key={`discount-${i}`} className="flex justify-between text-tertiary">
          <span>{discount.label}</span>
          <span>-₹{discount.amount.toLocaleString("en-IN")}</span>
        </div>
      ))}

      <div className="flex justify-between border-t border-border pt-1.5 font-medium text-foreground">
        <span>Total Amount</span>
        <span>₹{booking.pricing.totalAmount.toLocaleString("en-IN")}</span>
      </div>
      <div className="flex justify-between text-tertiary">
        <span>Amount Paid</span>
        <span>₹{amountPaid.toLocaleString("en-IN")}</span>
      </div>
      <div className="flex justify-between font-medium text-warning">
        <span>Payment Due</span>
        <span>₹{booking.balanceDue.toLocaleString("en-IN")}</span>
      </div>

      {(booking.advancePaid > 0 || payments.length > 0) && (
        <div className="mt-1 flex flex-col gap-1 border-t border-border pt-1.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Payments</p>
          {booking.advancePaid > 0 && (
            <div className="flex justify-between gap-3 text-xs text-tertiary">
              <span className="truncate">
                Advance Payment
                {booking.advancePaymentMethod ? ` · ${PAYMENT_METHOD_LABELS[booking.advancePaymentMethod] ?? booking.advancePaymentMethod}` : ""}
              </span>
              <span className="shrink-0">₹{booking.advancePaid.toLocaleString("en-IN")}</span>
            </div>
          )}
          {payments.map((payment, i) => (
            <div key={i} className="flex justify-between gap-3 text-xs text-tertiary">
              <span className="truncate">
                {formatDateTime(payment.recordedAt)} · {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                {payment.note ? ` — ${payment.note}` : ""}
              </span>
              <span className="shrink-0">₹{payment.amount.toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
