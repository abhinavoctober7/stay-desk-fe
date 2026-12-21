import PhoneInput from "./PhoneInput"
import ErrorMessage from "./ErrorMessage"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import { WhatsAppIcon, MessageIcon } from "./icons"

// Phone entry + OTP channel choice (WhatsApp primary, SMS fallback).
// `onSend(channel)` requests an OTP via the chosen channel.
export default function PhoneStep({ phone, onPhoneChange, error, channel, isSendingOtp, onSend, label = "Phone Number" }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSend("whatsapp")
      }}
      className="space-y-5"
    >
      <div>
        <label className="mb-1.5 block text-sm font-medium text-label">{label}</label>
        <PhoneInput value={phone} onChange={onPhoneChange} />
      </div>

      <ErrorMessage message={error} />

      <div className="space-y-2.5">
        <PrimaryButton type="submit" disabled={isSendingOtp}>
          <WhatsAppIcon className="h-4 w-4" />
          {isSendingOtp && channel === "whatsapp" ? "Sending…" : "Send OTP on WhatsApp"}
        </PrimaryButton>

        <SecondaryButton type="button" onClick={() => onSend("sms")} disabled={isSendingOtp}>
          <MessageIcon className="h-4 w-4" />
          {isSendingOtp && channel === "sms" ? "Sending…" : "Send via SMS (Text)"}
        </SecondaryButton>
      </div>
    </form>
  )
}
