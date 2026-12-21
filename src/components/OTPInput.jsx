import { useEffect, useRef } from "react"

function sanitizeToDigit(input) {
  return input.replace(/\D/g, "").slice(0, 1)
}

// Six focus-managed single-digit boxes with paste/backspace/arrow-key support.
export default function OTPInput({ otp, setOtp }) {
  const length = otp.length
  const inputRefs = useRef([])
  const ids = otp.map((_, i) => `otp-digit-${i}`)

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  function focusIndex(i) {
    if (i < 0 || i >= length) return
    inputRefs.current[i]?.focus()
  }

  function handleChange(e, index) {
    const digit = sanitizeToDigit(e.target.value)
    const updated = [...otp]
    updated[index] = digit
    setOtp(updated)
    if (digit && index < length - 1) focusIndex(index + 1)
  }

  function handleKeyDown(e, index) {
    if (e.key === "Backspace") {
      if (otp[index] === "" && index > 0) {
        const prev = index - 1
        const updated = [...otp]
        updated[prev] = ""
        setOtp(updated)
        focusIndex(prev)
      }
    }
    if (e.key === "ArrowLeft") focusIndex(index - 1)
    if (e.key === "ArrowRight") focusIndex(index + 1)
  }

  function handlePaste(e, index) {
    const pasted = e.clipboardData.getData("text")
    const digits = pasted.replace(/\D/g, "").slice(0, length - index)
    if (digits.length === 0) return
    const updated = [...otp]
    digits.split("").forEach((d, offset) => {
      updated[index + offset] = d
    })
    setOtp(updated)
    const next = index + digits.length
    focusIndex(next < length ? next : length - 1)
  }

  return (
    <div className="flex w-full flex-row flex-nowrap items-center justify-between gap-2">
      {otp.map((value, index) => (
        <input
          key={ids[index] ?? index}
          id={ids[index] ?? undefined}
          ref={(el) => {
            inputRefs.current[index] = el
          }}
          value={value}
          onChange={(e) => handleChange(e, index)}
          onKeyDown={(e) => handleKeyDown(e, index)}
          onPaste={(e) => handlePaste(e, index)}
          inputMode="numeric"
          type="text"
          autoComplete="one-time-code"
          maxLength={1}
          className="h-14 min-w-0 flex-1 rounded-lg border border-border-strong bg-nav-surface text-center text-xl font-semibold text-foreground outline-none transition focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/40"
          onFocus={(e) => e.currentTarget.select()}
          aria-label={`OTP digit ${index + 1}`}
        />
      ))}
    </div>
  )
}
