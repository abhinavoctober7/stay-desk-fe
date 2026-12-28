import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import Form, { setPath } from "../components/Form"
import PrimaryButton from "../components/PrimaryButton"
import SecondaryButton from "../components/SecondaryButton"
import Stepper from "../components/Stepper"
import RoomTypesCard from "../components/RoomTypesCard"
import RoomsCard from "../components/RoomsCard"
import CreatePropertyCard from "../components/CreatePropertyCard"
import Skeleton from "../components/Skeleton"
import { validateForm } from "../lib/validators"
import { useGetPropertyQuery, useUpdatePropertyMutation, useListRoomTypesQuery, useListRoomsQuery } from "../store/apiSlice"
import { useProperty } from "../lib/PropertyContext"
import { propertySettingsFormConfig } from "./propertySettingsFormConfig"

// Wizard breakdown of PRD.md §4.8's items (minus §7 "Branding", §9 "Payment
// methods" and §10 "Notification preferences" — none built) into four
// steps. Each entry's index lines up with STEPS below; the strings are the
// `Form` section titles (propertySettingsFormConfig.js) that belong to that
// step — Room Types/Rooms aren't `Form` sections at all (they're their own
// cards), so they're wired in directly by step index instead.
function stepStorageKey(propertyId) {
  return `stayDesk:propertySettingsStep:${propertyId}`
}

const STEPS = ["Property Details", "Room Types", "Rooms", "Invoicing"]
const STEP_SECTION_TITLES = [
  ["Property Information", "Address", "Check-in / Check-out"],
  [],
  [],
  ["Invoice Configuration"],
]

function valuesFromProperty(property) {
  return {
    name: property?.name ?? "",
    address: {
      line1: property?.address?.line1 ?? "",
      city: property?.address?.city ?? "",
      state: property?.address?.state ?? "",
      postalCode: property?.address?.postalCode ?? "",
    },
    checkInTime: property?.checkInTime ?? "",
    checkOutTime: property?.checkOutTime ?? "",
    invoiceConfig: {
      numberPrefix: property?.invoiceConfig?.numberPrefix ?? "",
      startingNumber: property?.invoiceConfig?.startingNumber != null ? String(property.invoiceConfig.startingNumber) : "",
      footerText: property?.invoiceConfig?.footerText ?? "",
      gstNumber: property?.invoiceConfig?.gstNumber ?? "",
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

function PropertySettingsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-[62px] w-full rounded-lg" />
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
// check-out timings", §6 "Room & room-type management" and §8 "Invoice
// configuration" (PRD.md §4.8). §7 "Branding", §9 "Payment methods" and §10
// "Notification preferences" aren't built.
//
// Room types/rooms (RoomTypesCard/RoomsCard) are separate from the Property
// document's own fields — each add/delete hits the API immediately (their
// RTK Query tag invalidation refetches the relevant list on its own),
// independent of this page's single "Save Changes" button (which only
// covers the fields in `values`, e.g. name/address/tax).
//
// PropertyContext's list is deliberately lean (name/status only, for the
// sidebar switcher) — it never carries address/contact/tax fields. This page
// fetches the full record itself via GET /api/properties/:id whenever the
// selected property changes, rather than reading those fields off the list.
export default function PropertySettings() {
  const navigate = useNavigate()
  const { properties, selectedId, setSelectedId, loading: propertiesLoading, refresh } = useProperty()
  const [values, setValues] = useState(valuesFromProperty(null))
  const [errors, setErrors] = useState({})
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
    // Restore whichever step this property was last left on (e.g. a hard
    // refresh while on "Tax & Invoicing" should land back there), not always 0.
    let savedStep = 0
    try {
      const raw = localStorage.getItem(stepStorageKey(property._id))
      if (raw != null) savedStep = Number(raw)
    } catch {
      // ignore — e.g. storage disabled/private browsing
    }
    setStep(Number.isInteger(savedStep) && savedStep >= 0 && savedStep < STEPS.length ? savedStep : 0)
  }, [propertyData])

  useEffect(() => {
    // Guard against a race with the restore effect above: `step`'s own
    // useState(0) default would otherwise persist (and clobber a previously
    // saved step) the instant selectedId resolves, before propertyData — a
    // slower network round trip — has had a chance to restore it first.
    if (!selectedId || lastAppliedPropertyId.current !== selectedId) return
    try {
      localStorage.setItem(stepStorageKey(selectedId), String(step))
    } catch {
      // ignore — e.g. storage disabled/private browsing
    }
  }, [step, selectedId])

  useEffect(() => {
    if (propertyFetchFailed) toast.error("Couldn't load this property.")
  }, [propertyFetchFailed])

  const handleChange = (path, value) => {
    setValues((v) => setPath(v, path, value))
    setErrors((prev) => {
      if (!prev[path]) return prev
      const { [path]: _removed, ...rest } = prev
      return rest
    })
  }

  const handleSave = async () => {
    const found = validateForm(propertySettingsFormConfig, values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      // No separate banner — the invalid fields are already highlighted
      // (red border + inline message) by Form itself; just jump there.
      setStep(stepForField(Object.keys(found)[0]))
      return
    }

    try {
      const { property } = await updateProperty({ id: selectedId, ...values }).unwrap()
      setValues(valuesFromProperty(property))
      // Behaves like "Next" on success — advances to the following step.
      // No separate "Saved" message; arriving at the next step is the
      // confirmation. Save failures already surface via the global toast
      // middleware (toastMiddleware.js) — no need to duplicate. From the
      // last step ("Invoicing"), a successful save is the end of the
      // wizard — send the user to the Hotel Dashboard instead of no-op
      // clamping on the same step.
      if (step === STEPS.length - 1) {
        navigate("/")
      } else {
        setStep((s) => s + 1)
      }
    } catch {
      // handled by toastMiddleware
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

  // Room Types/Rooms render their own Card, so the Back/Save & Continue
  // pair lives inside that card's own footer instead of floating below it
  // as a separate page-level bar — only the Form-based steps (Property
  // Details, Invoicing) still get the page-level one.
  const stepNavButtons = (
    <>
      <SecondaryButton
        type="button"
        onClick={() => setStep((s) => Math.max(0, s - 1))}
        disabled={step === 0}
        className="!w-auto shrink-0 !py-2 px-4 text-xs"
      >
        Back
      </SecondaryButton>

      <PrimaryButton
        type="button"
        onClick={handleSave}
        loading={saving}
        className="!w-auto shrink-0 !py-2 px-4 text-xs"
      >
        {step < STEPS.length - 1 ? "Save & Continue" : "Save Changes"}
      </PrimaryButton>
    </>
  )

  return (
    <div className="flex h-full flex-col">
      <Stepper steps={STEPS} currentStep={step} />

      <div className="flex-1 space-y-4">
        {stepFormConfig.sections.length > 0 && (
          <Form config={stepFormConfig} values={values} onChange={handleChange} errors={errors} />
        )}

        {step === 1 && (
          <RoomTypesCard
            propertyId={selectedId}
            roomTypes={roomTypes}
            rooms={rooms}
            loading={loadingRoomTypes || loadingRooms}
            footer={stepNavButtons}
          />
        )}

        {step === 2 && (
          <RoomsCard
            propertyId={selectedId}
            rooms={rooms}
            roomTypes={roomTypes}
            loading={loadingRoomTypes || loadingRooms}
            footer={stepNavButtons}
          />
        )}
      </div>

      {step !== 1 && step !== 2 && <div className="flex items-center justify-between gap-3 pt-4">{stepNavButtons}</div>}
    </div>
  )
}
