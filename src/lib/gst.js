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

export function computeGstAmount(nightlyRates, nights) {
  const rawTax = nightlyRates.reduce((sum, rate) => sum + rate * nights * gstRateForNightlyRate(rate), 0)
  return Math.round(rawTax * 100) / 100
}
