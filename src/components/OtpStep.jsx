import OTPInput from "./OTPInput"
import OtpActions from "./OtpActions"
import ErrorMessage from "./ErrorMessage"
import PrimaryButton from "./PrimaryButton"

// OTP entry + verify, with change-number / resend actions.
export default function OtpStep({
  otp,
  setOtp,
  channel,
  error,
  isSendingOtp,
  isVerifyingOtp,
  onVerify,
  onChangeNumber,
  onResend,
  cooldown = 0,
  verifyLabel = "Verify & Sign in",
}) {
  return (
    <form onSubmit={onVerify} className="space-y-5">
      <OTPInput otp={otp} setOtp={setOtp} />
      <ErrorMessage message={error} />
      <PrimaryButton type="submit" loading={isVerifyingOtp} disabled={isVerifyingOtp || isSendingOtp}>
        {verifyLabel}
      </PrimaryButton>

      <OtpActions
        channel={channel}
        onChangeNumber={onChangeNumber}
        onResend={onResend}
        resending={isSendingOtp}
        disabled={isVerifyingOtp || isSendingOtp}
        cooldown={cooldown}
      />
    </form>
  )
}
