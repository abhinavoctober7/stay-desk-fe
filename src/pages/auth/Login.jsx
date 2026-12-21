import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import AuthLayout from "../../layout/AuthLayout"
import PhoneStep from "../../components/PhoneStep"
import OtpStep from "../../components/OtpStep"
import SecureFooter from "../../components/SecureFooter"
import { patterns } from "../../lib/validators"
import { useAuth } from "../../lib/AuthContext"
import { useOtpFlow, OTP_LENGTH } from "../../lib/useOtpFlow"
import { useLoginSendOtpMutation, useLoginVerifyOtpMutation } from "../../store/apiSlice"

const CHANNEL_LABEL = { whatsapp: "WhatsApp", sms: "SMS" }

// Owner/staff sign-in — phone + OTP (WhatsApp primary, SMS fallback), per
// PRD.md §13: no passwords are collected or stored.
export default function Login() {
  const navigate = useNavigate()
  const { refresh } = useAuth()
  const [step, setStep] = useState("phone") // "phone" | "otp"
  const [phone, setPhone] = useState("")
  const [error, setError] = useState("")
  const otpFlow = useOtpFlow()
  const [loginSendOtp] = useLoginSendOtpMutation()
  const [loginVerifyOtp] = useLoginVerifyOtpMutation()

  const phoneDigits = phone.replace(/\D/g, "")

  const requestOtp = async (selectedChannel) => {
    setError("")
    if (otpFlow.cooldown > 0) return
    if (!patterns.phone.test(phoneDigits)) {
      setError("Enter a valid phone number.")
      return
    }
    const result = await otpFlow.requestOtp(selectedChannel, (channel) =>
      loginSendOtp({ phone: phoneDigits, channel }).unwrap()
    )
    if (result.ok) setStep("otp")
    else setError(result.error)
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError("")
    if (otpFlow.otpValue.length < OTP_LENGTH) {
      setError("Enter the complete 6-digit code.")
      return
    }
    const result = await otpFlow.verifyOtp((code) => loginVerifyOtp({ phone: phoneDigits, otp: code }).unwrap())
    if (result.ok) {
      await refresh()
      navigate("/")
    } else {
      setError(result.error)
    }
  }

  const changeNumber = () => {
    setStep("phone")
    otpFlow.resetOtp()
    setError("")
  }

  return (
    <AuthLayout maxWidth="max-w-sm">
      <h1
        className="mb-1 text-center text-3xl text-foreground"
        style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
      >
        Welcome Back
      </h1>
      <p className="mb-8 text-center text-sm text-muted">
        {step === "phone" ? "Sign in with your phone number" : `Code sent via ${CHANNEL_LABEL[otpFlow.channel]} to +91 ${phoneDigits}`}
      </p>

      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        {step === "phone" ? (
          <PhoneStep
            phone={phone}
            onPhoneChange={setPhone}
            error={error}
            channel={otpFlow.channel}
            isSendingOtp={otpFlow.isSendingOtp}
            onSend={requestOtp}
          />
        ) : (
          <OtpStep
            otp={otpFlow.otp}
            setOtp={otpFlow.setOtp}
            channel={otpFlow.channel}
            error={error}
            isSendingOtp={otpFlow.isSendingOtp}
            isVerifyingOtp={otpFlow.isVerifyingOtp}
            onVerify={handleVerifyOtp}
            onChangeNumber={changeNumber}
            onResend={() => requestOtp(otpFlow.channel)}
            cooldown={otpFlow.cooldown}
          />
        )}
      </div>

      <SecureFooter />

      <p className="mt-6 text-center text-sm text-muted">
        New business?{" "}
        <Link to="/register" className="font-medium text-accent hover:text-accent-hover">
          Register here
        </Link>
      </p>
    </AuthLayout>
  )
}
