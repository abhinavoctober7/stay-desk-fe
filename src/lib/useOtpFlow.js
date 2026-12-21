import { useEffect, useState } from "react"

export const OTP_LENGTH = 6
const RESEND_COOLDOWN = 60 // seconds before a resend is allowed

// TEMP: no real WhatsApp/SMS provider wired up yet, so the backend issues
// this fixed code for every phone/purpose (see backend/src/lib/otp.js) — the
// OTP boxes start pre-filled with it so no one has to go look it up.
const HARDCODED_OTP = "123456".split("")

// Shared OTP-flow state (Login.jsx and TenantRegister.jsx were previously
// duplicating all of this verbatim): the digit array, channel, resend
// cooldown timer, and in-flight flags. Validation and error-message state
// stay with the caller since each page handles them differently — this hook
// only owns what both pages do identically.
//
// `requestOtp`/`verifyOtp` wrap the caller's own API call, handling
// loading state and turning a thrown error into a `{ ok: false, error }`
// result so callers don't need their own try/catch.
export function useOtpFlow() {
  const [otp, setOtp] = useState(HARDCODED_OTP)
  const [channel, setChannel] = useState("whatsapp")
  const [cooldown, setCooldown] = useState(0)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const id = setInterval(() => setCooldown((s) => s - 1), 1000)
    return () => clearInterval(id)
  }, [cooldown])

  const otpValue = otp.join("")

  async function requestOtp(selectedChannel, sendFn) {
    setChannel(selectedChannel)
    setIsSendingOtp(true)
    try {
      await sendFn(selectedChannel)
      setCooldown(RESEND_COOLDOWN)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err.message }
    } finally {
      setIsSendingOtp(false)
    }
  }

  async function verifyOtp(verifyFn) {
    setIsVerifyingOtp(true)
    try {
      await verifyFn(otpValue)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err.message }
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  function resetOtp() {
    setOtp(HARDCODED_OTP)
  }

  return { otp, setOtp, otpValue, channel, cooldown, isSendingOtp, isVerifyingOtp, requestOtp, verifyOtp, resetOtp }
}
