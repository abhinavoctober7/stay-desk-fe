import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import AuthLayout from "../../layout/AuthLayout"
import Form, { setPath } from "../../components/Form"
import OtpStep from "../../components/OtpStep"
import PrimaryButton from "../../components/PrimaryButton"
import SecondaryButton from "../../components/SecondaryButton"
import ErrorMessage from "../../components/ErrorMessage"
import StatusMessage from "../../components/StatusMessage"
import { WhatsAppIcon, MessageIcon } from "../../components/icons"
import { getPath } from "../../lib/objectPath"
import { validateForm } from "../../lib/validators"
import { tenantRegisterFormConfig } from "./tenantRegisterFormConfig"
import { useAuth } from "../../lib/AuthContext"
import { useOtpFlow, OTP_LENGTH } from "../../lib/useOtpFlow"
import { useRegisterSendOtpMutation, useRegisterVerifyOtpMutation } from "../../store/apiSlice"

const CHANNEL_LABEL = { whatsapp: "WhatsApp", sms: "SMS" }

export default function TenantRegister() {
  const navigate = useNavigate()
  const { refresh } = useAuth()
  const [step, setStep] = useState("form") // "form" | "otp" | "success"
  const [tenant, setTenant] = useState({})
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState("")
  const [otpError, setOtpError] = useState("")
  const otpFlow = useOtpFlow()
  const [registerSendOtp] = useRegisterSendOtpMutation()
  const [registerVerifyOtp] = useRegisterVerifyOtpMutation()

  const handleChange = (path, value) => {
    setTenant((t) => setPath(t, path, value))

    setErrors((prev) => {
      if (!prev[path]) return prev
      const { [path]: _removed, ...rest } = prev
      return rest
    })
  }

  const sendOtp = async (selectedChannel) => {
    const found = validateForm(tenantRegisterFormConfig, tenant)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError("Please fix the highlighted fields before continuing.")
      return
    }

    setFormError("")
    const result = await otpFlow.requestOtp(selectedChannel, (channel) =>
      registerSendOtp({
        ownerName: getPath(tenant, "ownerName"),
        name: getPath(tenant, "name"),
        contactPhone: getPath(tenant, "contactPhone"),
        channel,
      }).unwrap()
    )
    if (result.ok) setStep("otp")
    else setFormError(result.error)
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setOtpError("")
    if (otpFlow.otpValue.length < OTP_LENGTH) {
      setOtpError("Enter the complete 6-digit code.")
      return
    }
    const result = await otpFlow.verifyOtp((code) =>
      registerVerifyOtp({
        ownerName: getPath(tenant, "ownerName"),
        name: getPath(tenant, "name"),
        contactPhone: getPath(tenant, "contactPhone"),
        otp: code,
      }).unwrap()
    )
    if (result.ok) {
      await refresh()
      setStep("success")
    } else {
      setOtpError(result.error)
    }
  }

  const changeNumber = () => {
    setStep("form")
    otpFlow.resetOtp()
    setOtpError("")
  }

  const contactPhoneDigits = getPath(tenant, "contactPhone")?.replace(/\D/g, "") ?? ""

  if (step === "success") {
    return (
      <AuthLayout maxWidth="max-w-lg">
        <div className="rounded-lg border border-border bg-surface px-8 py-10 text-center">
          <StatusMessage tone="success" className="justify-center text-base">
            Business account created
          </StatusMessage>
          <h1
            className="mt-4 text-3xl text-foreground"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Welcome To STAY PILOT
          </h1>
          <p className="mt-3 text-sm text-muted">
            {getPath(tenant, "name")} is set up. Next, select a subscription plan and
            create your first property.
          </p>
          <div className="mt-8">
            <PrimaryButton type="button" onClick={() => navigate("/")}>
              Continue to Dashboard
            </PrimaryButton>
          </div>
        </div>
      </AuthLayout>
    )
  }

  if (step === "otp") {
    return (
      <AuthLayout maxWidth="max-w-sm">
        <h1
          className="mb-1 text-center text-3xl text-foreground"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Verify Your Phone
        </h1>
        <p className="mb-8 text-center text-sm text-muted">
          Code sent via {CHANNEL_LABEL[otpFlow.channel]} to +91 {contactPhoneDigits}
        </p>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <OtpStep
            otp={otpFlow.otp}
            setOtp={otpFlow.setOtp}
            channel={otpFlow.channel}
            error={otpError}
            isSendingOtp={otpFlow.isSendingOtp}
            isVerifyingOtp={otpFlow.isVerifyingOtp}
            onVerify={handleVerifyOtp}
            onChangeNumber={changeNumber}
            onResend={() => sendOtp(otpFlow.channel)}
            cooldown={otpFlow.cooldown}
            verifyLabel="Verify & Create Account"
          />
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout maxWidth="max-w-xl">
      <div className="mb-6 text-center">
        <h1
          className="text-3xl text-foreground"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Register Your Hotel Business
        </h1>
        <p className="mt-2 text-sm text-muted">
          Just a few details to get started — we'll text you a one-time code to sign in.
        </p>
      </div>

      {formError && (
        <div className="mb-4">
          <ErrorMessage message={formError} />
        </div>
      )}

      <Form
        className="bg-surface"
        config={tenantRegisterFormConfig}
        values={tenant}
        onChange={handleChange}
        errors={errors}
        footer={
          <div className="flex flex-col items-center gap-3">
            <div className="w-full space-y-2.5 sm:w-72">
              <PrimaryButton
                type="button"
                onClick={() => sendOtp("whatsapp")}
                loading={otpFlow.isSendingOtp && otpFlow.channel === "whatsapp"}
                disabled={otpFlow.isSendingOtp}
              >
                <WhatsAppIcon className="h-4 w-4" />
                Send OTP on WhatsApp
              </PrimaryButton>
              <SecondaryButton
                type="button"
                onClick={() => sendOtp("sms")}
                loading={otpFlow.isSendingOtp && otpFlow.channel === "sms"}
                disabled={otpFlow.isSendingOtp}
              >
                <MessageIcon className="h-4 w-4" />
                Send via SMS (Text)
              </SecondaryButton>
            </div>
            <p className="text-sm text-muted">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-accent hover:text-accent-hover">
                Sign in
              </Link>
            </p>
          </div>
        }
      />
    </AuthLayout>
  )
}
