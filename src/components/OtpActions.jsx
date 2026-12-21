const CHANNEL_LABEL = { whatsapp: "WhatsApp", sms: "SMS" }

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, "0")}`
}

// "Change number" / "Resend" row beneath the OTP boxes, with a resend cooldown.
export default function OtpActions({ channel, onChangeNumber, onResend, resending = false, disabled = false, cooldown = 0 }) {
  const waiting = cooldown > 0

  let resendLabel
  if (resending) resendLabel = "Resending…"
  else if (waiting) resendLabel = `Resend in ${formatTime(cooldown)}`
  else resendLabel = `Resend on ${CHANNEL_LABEL[channel]}`

  return (
    <div className="flex items-center justify-between text-xs">
      <button type="button" onClick={onChangeNumber} className="font-medium text-muted transition hover:text-foreground">
        ← Change number
      </button>
      <button
        type="button"
        onClick={onResend}
        disabled={disabled || waiting}
        className="font-medium text-accent transition hover:text-accent-hover disabled:opacity-50 disabled:hover:text-accent"
      >
        {resendLabel}
      </button>
    </div>
  )
}
