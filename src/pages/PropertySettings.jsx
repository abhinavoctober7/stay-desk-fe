import { useEffect, useRef, useState } from "react"
import Form, { setPath } from "../components/Form"
import PrimaryButton from "../components/PrimaryButton"
import SecondaryButton from "../components/SecondaryButton"
import ErrorMessage from "../components/ErrorMessage"
import Stepper from "../components/Stepper"
import RoomTypesCard from "../components/RoomTypesCard"
import RoomsCard from "../components/RoomsCard"
import LogoCard from "../components/LogoCard"
import TaxConfigurationCard from "../components/TaxConfigurationCard"
import CreatePropertyCard from "../components/CreatePropertyCard"
import Skeleton from "../components/Skeleton"
import { validateForm } from "../lib/validators"
import { useGetPropertyQuery, useUpdatePropertyMutation, useListRoomTypesQuery, useListRoomsQuery } from "../store/apiSlice"
import { useProperty } from "../lib/PropertyContext"
import { propertySettingsFormConfig, TAX_TYPE_OPTIONS } from "./propertySettingsFormConfig"

// Wizard breakdown of PRD.md §4.8's ten items into five steps. Each entry's
// index lines up with STEPS below; the strings are the `Form` section
// titles (propertySettingsFormConfig.js) that belong to that step — Tax
// Configuration and Rooms/Room Types aren't `Form` sections at all (they're
// their own cards), so they're wired in directly by step index instead.
const STEPS = ["Property Details", "Branding & Policy", "Tax & Invoicing", "Rooms", "Payments & Alerts"]
const STEP_SECTION_TITLES = [
  ["Property Information", "Address", "Check-in / Check-out"],
  ["Branding", "Cancellation Policy"],
  ["Invoice Configuration"],
  [],
  ["Payment Methods", "Notification Preferences"],
]

function valuesFromProperty(property) {
  return {
    name: property?.name ?? "",
    contactEmail: property?.contactEmail ?? "",
    contactPhone: property?.contactPhone ?? "",
    address: {
      line1: property?.address?.line1 ?? "",
      line2: property?.address?.line2 ?? "",
      city: property?.address?.city ?? "",
      state: property?.address?.state ?? "",
      country: property?.address?.country ?? "",
      postalCode: property?.address?.postalCode ?? "",
    },
    checkInTime: property?.checkInTime ?? "",
    checkOutTime: property?.checkOutTime ?? "",
    taxConfig: (property?.taxConfig ?? []).map((tax) => ({
      name: tax.name ?? "",
      rate: tax.rate != null ? String(tax.rate) : "",
      type: tax.type ?? "percentage",
    })),
    cancellationPolicy: property?.cancellationPolicy ?? "",
    primaryColor: property?.branding?.primaryColor ?? "",
    invoiceConfig: {
      numberPrefix: property?.invoiceConfig?.numberPrefix ?? "",
      startingNumber: property?.invoiceConfig?.startingNumber != null ? String(property.invoiceConfig.startingNumber) : "",
      footerText: property?.invoiceConfig?.footerText ?? "",
    },
    paymentMethods: {
      cash: Boolean(property?.paymentMethods?.cash),
      card: Boolean(property?.paymentMethods?.card),
      upi: Boolean(property?.paymentMethods?.upi),
      bankTransfer: Boolean(property?.paymentMethods?.bankTransfer),
      cheque: Boolean(property?.paymentMethods?.cheque),
    },
    notificationPreferences: {
      newReservation: Boolean(property?.notificationPreferences?.newReservation),
      cancellation: Boolean(property?.notificationPreferences?.cancellation),
      checkInReminder: Boolean(property?.notificationPreferences?.checkInReminder),
      checkOutReminder: Boolean(property?.notificationPreferences?.checkOutReminder),
      paymentReceived: Boolean(property?.notificationPreferences?.paymentReceived),
    },
  }
}

// Which step (index into STEPS) a given `Form` field name's section belongs
// to — used to jump validation failures into view instead of leaving them
// highlighted on a step the user isn't looking at.
function stepForField(fieldName) {
  for (const section of propertySettingsFormConfig.sections) {
    if (!section.fields.some((f) => f.name === fieldName)) continue
    const stepIndex = STEP_SECTION_TITLES.findIndex((titles) => titles.includes(section.title))
    if (stepIndex !== -1) return stepIndex
  }
  return 0
}

// Validates tax rows and coerces `rate` back to a Number for the API.
// Returns { error } on the first bad row, or { value }.
function sanitizeTaxConfig(taxConfig) {
  const value = []
  for (const tax of taxConfig) {
    const name = tax.name.trim()
    const rate = Number(tax.rate)
    if (!name) return { error: "Enter a name for every tax." }
    if (!Number.isFinite(rate) || rate < 0) return { error: "Enter a valid tax rate." }
    value.push({ name, rate, type: tax.type })
  }
  return { value }
}

function PropertySettingsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-[52px] w-full rounded-lg" />
      <div className="rounded-lg border border-border bg-background p-5">
        <Skeleton className="mb-4 h-4 w-48" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
      <Skeleton className="h-24 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-32 w-full rounded-lg" />
      <div className="flex justify-end">
        <Skeleton className="h-10 w-36" />
      </div>
    </div>
  )
}

// Property Settings §1 "Property info & contact details", §2 "Check-in /
// check-out timings", §4 "Tax configuration", §5 "Cancellation policy", §6
// "Room & room-type management", §7 "Branding", §8 "Invoice configuration",
// §9 "Payment methods" and §10 "Notification preferences" (PRD.md §4.8) —
// every item in the Property Settings module.
//
// Room types/rooms (RoomTypesCard/RoomsCard) and the logo (LogoCard) are
// separate from the Property document's own fields — each add/delete/upload
// hits the API immediately (their RTK Query tag invalidation refetches the
// relevant list on its own), independent of this page's single "Save
// Changes" button (which only covers the fields in `values`, e.g.
// name/address/tax/cancellationPolicy/primaryColor).
//
// PropertyContext's list is deliberately lean (name/status only, for the
// sidebar switcher) — it never carries address/contact/tax fields. This page
// fetches the full record itself via GET /api/properties/:id whenever the
// selected property changes, rather than reading those fields off the list.
export default function PropertySettings() {
  const { properties, selectedId, setSelectedId, loading: propertiesLoading, refresh } = useProperty()
  const [values, setValues] = useState(valuesFromProperty(null))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState("")
  const [step, setStep] = useState(0)

  const { data: propertyData, isLoading: loadingProperty, isError: propertyFetchFailed } = useGetPropertyQuery(
    selectedId,
    { skip: !selectedId }
  )
  const [updateProperty, { isLoading: saving }] = useUpdatePropertyMutation()

  const { data: roomTypesData, isLoading: loadingRoomTypes } = useListRoomTypesQuery(selectedId, { skip: !selectedId })
  const { data: roomsData, isLoading: loadingRooms } = useListRoomsQuery(selectedId, { skip: !selectedId })
  const roomTypes = roomTypesData?.roomTypes ?? []
  const rooms = roomsData?.rooms ?? []

  const logoUrl = propertyData?.property?.branding?.logoUrl ?? null

  // Seed the editable form from the fetched property only when the property
  // itself changes (switching selectedId) — not on every background refetch
  // of the SAME property (e.g. the one triggered by this page's own Save),
  // which would otherwise clobber in-progress edits.
  const lastAppliedPropertyId = useRef(null)
  useEffect(() => {
    const property = propertyData?.property
    if (!property || lastAppliedPropertyId.current === property._id) return
    lastAppliedPropertyId.current = property._id
    setValues(valuesFromProperty(property))
    setErrors({})
    setFormError("")
    setStep(0)
  }, [propertyData])

  useEffect(() => {
    if (propertyFetchFailed) setFormError("Couldn't load this property.")
  }, [propertyFetchFailed])

  const handleChange = (path, value) => {
    setValues((v) => setPath(v, path, value))
    setErrors((prev) => {
      if (!prev[path]) return prev
      const { [path]: _removed, ...rest } = prev
      return rest
    })
  }

  const addTaxRow = () => {
    setValues((v) => ({ ...v, taxConfig: [...v.taxConfig, { name: "", rate: "", type: "percentage" }] }))
  }

  const removeTaxRow = (index) => {
    setValues((v) => ({ ...v, taxConfig: v.taxConfig.filter((_, i) => i !== index) }))
  }

  const updateTaxRow = (index, field, value) => {
    setValues((v) => ({
      ...v,
      taxConfig: v.taxConfig.map((tax, i) => (i === index ? { ...tax, [field]: value } : tax)),
    }))
  }

  const handleSave = async () => {
    const found = validateForm(propertySettingsFormConfig, values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError("Please fix the highlighted fields before saving.")
      setStep(stepForField(Object.keys(found)[0]))
      return
    }

    const taxResult = sanitizeTaxConfig(values.taxConfig)
    if (taxResult.error) {
      setFormError(taxResult.error)
      setStep(2) // "Tax & Invoicing"
      return
    }

    setFormError("")
    try {
      const { property } = await updateProperty({ id: selectedId, ...values, taxConfig: taxResult.value }).unwrap()
      setValues(valuesFromProperty(property))
      // Behaves like "Next" on success — advances to the following step (a
      // no-op clamp if already on the last one). No separate "Saved"
      // message; arriving at the next step (or staying put on an error
      // below) is the confirmation.
      setStep((s) => Math.min(STEPS.length - 1, s + 1))
    } catch (err) {
      setFormError(err.message)
    }
  }

  if (propertiesLoading || loadingProperty) return <PropertySettingsSkeleton />

  if (properties.length === 0) {
    return (
      <CreatePropertyCard
        onCreated={async (propertyId) => {
          await refresh()
          setSelectedId(propertyId)
        }}
      />
    )
  }

  const stepFormConfig = {
    sections: propertySettingsFormConfig.sections.filter((s) => STEP_SECTION_TITLES[step].includes(s.title)),
  }

  return (
    <>
      <Stepper steps={STEPS} currentStep={step} onStepClick={setStep} />

      {formError && (
        <div className="mb-4">
          <ErrorMessage message={formError} />
        </div>
      )}

      <div className="space-y-4">
        {stepFormConfig.sections.length > 0 && (
          <Form config={stepFormConfig} values={values} onChange={handleChange} errors={errors} />
        )}

        {step === 1 && <LogoCard propertyId={selectedId} logoUrl={logoUrl} />}

        {step === 2 && (
          <TaxConfigurationCard
            taxConfig={values.taxConfig}
            taxTypeOptions={TAX_TYPE_OPTIONS}
            onAddRow={addTaxRow}
            onRemoveRow={removeTaxRow}
            onUpdateRow={updateTaxRow}
          />
        )}

        {step === 3 && (
          <>
            <RoomTypesCard propertyId={selectedId} roomTypes={roomTypes} loading={loadingRoomTypes || loadingRooms} />
            <RoomsCard propertyId={selectedId} rooms={rooms} roomTypes={roomTypes} loading={loadingRoomTypes || loadingRooms} />
          </>
        )}

        <div className="flex items-center justify-between gap-3">
          <SecondaryButton
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="!w-auto shrink-0 px-5"
          >
            Back
          </SecondaryButton>

          <PrimaryButton type="button" onClick={handleSave} loading={saving} className="!w-auto shrink-0 px-6">
            {step < STEPS.length - 1 ? "Save & Continue" : "Save Changes"}
          </PrimaryButton>
        </div>
      </div>
    </>
  )
}
