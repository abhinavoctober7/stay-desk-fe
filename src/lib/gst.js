// Mirrors backend/src/controllers/reservation.controller.js's India hotel-
// accommodation GST slabs (SAC 996311) — used here only for the live total
// preview in CreateReservationModal; the backend is the authoritative
// calculation on actual booking creation. Per room, per night tariff
// decides the slab independently of every other room or the total value:
//   ≤ ₹7,500/night → 5%  (2.5% CGST + 2.5% SGST)
//   > ₹7,500/night → 18% (9% CGST + 9% SGST)
const GST_THRESHOLD_PER_NIGHT = 7500
const GST_RATE_CONCESSIONAL = 0.05
const GST_RATE_STANDARD = 0.18

export function gstRateForNightlyRate(nightlyRate) {
  return nightlyRate <= GST_THRESHOLD_PER_NIGHT ? GST_RATE_CONCESSIONAL : GST_RATE_STANDARD
}

// `taxInclusive`: when true, each nightly rate is treated as already
// including GST — base rent and tax are back-calculated out of it rather
// than added on top. The slab test still uses the entered rate itself.
export function computePricingPreview(nightlyRates, nights, taxInclusive = false) {
  let subtotal = 0
  let rawTax = 0

  for (const rate of nightlyRates) {
    const gstRate = gstRateForNightlyRate(rate)
    if (taxInclusive) {
      const baseRate = rate / (1 + gstRate)
      subtotal += baseRate * nights
      rawTax += (rate - baseRate) * nights
    } else {
      subtotal += rate * nights
      rawTax += rate * gstRate * nights
    }
  }

  subtotal = Math.round(subtotal * 100) / 100
  const taxAmount = Math.round(rawTax * 100) / 100
  return { subtotal, taxAmount, totalAmount: subtotal + taxAmount }
}
