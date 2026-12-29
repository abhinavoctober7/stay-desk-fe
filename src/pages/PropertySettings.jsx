import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"
import Form, { setPath } from "../components/Form"
import PrimaryButton from "../components/PrimaryButton"
import RoomTypesCard from "../components/RoomTypesCard"
import RoomsCard from "../components/RoomsCard"
import CreatePropertyCard from "../components/CreatePropertyCard"
import Skeleton from "../components/Skeleton"
import { validateForm } from "../lib/validators"
import { useGetPropertyQuery, useUpdatePropertyMutation, useListRoomTypesQuery, useListRoomsQuery } from "../store/apiSlice"
import { useProperty } from "../lib/PropertyContext"
import { propertySettingsFormConfig } from "./propertySettingsFormConfig"
import { PROPERTY_SETTINGS_SECTIONS } from "../lib/propertySettingsSections"

const DEFAULT_SECTION = PROPERTY_SETTINGS_SECTIONS[0].key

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

// Which submodule key a given `Form` field name's section belongs to —
// saving still validates the WHOLE property document (the backend's
// updateProperty is one PATCH covering every field together, so a blank
// required field on a submodule the user isn't currently looking at would
// otherwise fail silently) and jumps there if the first error isn't on the
// current page, rather than scoping validation/save to just one submodule.
function sectionForField(fieldName) {
  for (const section of propertySettingsFormConfig.sections) {
    if (!section.fields.some((f) => f.name === fieldName)) continue
    const match = PROPERTY_SETTINGS_SECTIONS.find((s) => s.titles.includes(section.title))
    if (match) return match.key
  }
  return DEFAULT_SECTION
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
// One component mounted across all four `/property-settings/:section`
// routes (same Route element, only the param changes) — so `values`/
// `errors` stay intact when `handleSave` jumps the user from one submodule
// to another to show a validation error that isn't on the current page.
//
// Room types/rooms (RoomTypesCard/RoomsCard) are separate from the Property
// document's own fields — each add/delete hits the API immediately (their
// RTK Query tag invalidation refetches the relevant list on its own),
// independent of this page's own "Save Changes" button (which only covers
// the fields in `values`, e.g. name/address/tax).
//
// PropertyContext's list is deliberately lean (name/status only, for the
// sidebar switcher) — it never carries address/contact/tax fields. This page
// fetches the full record itself via GET /api/properties/:id whenever the
// selected property changes, rather than reading those fields off the list.
export default function PropertySettings() {
  const navigate = useNavigate()
  const { section: rawSection } = useParams()
  const section = PROPERTY_SETTINGS_SECTIONS.some((s) => s.key === rawSection) ? rawSection : DEFAULT_SECTION
  const { properties, selectedId, setSelectedId, loading: propertiesLoading, refresh } = useProperty()
  const [values, setValues] = useState(valuesFromProperty(null))
  const [errors, setErrors] = useState({})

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
  }, [propertyData])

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
      // The invalid fields are already highlighted (red border + inline
      // message) by Form itself — just make sure the user is actually
      // looking at the submodule that has the first one.
      const target = sectionForField(Object.keys(found)[0])
      if (target !== section) navigate(`/property-settings/${target}`)
      return
    }

    try {
      const { property } = await updateProperty({ id: selectedId, ...values }).unwrap()
      setValues(valuesFromProperty(property))
      // No separate "Saved" banner — the global toast middleware
      // (toastMiddleware.js) already confirms via "Property saved".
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

  const activeSection = PROPERTY_SETTINGS_SECTIONS.find((s) => s.key === section)
  const sectionFormConfig = {
    sections: propertySettingsFormConfig.sections.filter((s) => activeSection.titles.includes(s.title)),
  }

  return (
    <div className="flex h-full flex-col gap-4">
      {sectionFormConfig.sections.length > 0 && (
        <Form config={sectionFormConfig} values={values} onChange={handleChange} errors={errors} />
      )}

      {section === "room-types" && (
        <RoomTypesCard
          propertyId={selectedId}
          roomTypes={roomTypes}
          rooms={rooms}
          loading={loadingRoomTypes || loadingRooms}
        />
      )}

      {section === "rooms" && (
        <RoomsCard propertyId={selectedId} rooms={rooms} roomTypes={roomTypes} loading={loadingRoomTypes || loadingRooms} />
      )}

      {sectionFormConfig.sections.length > 0 && (
        <div className="mt-auto flex items-center justify-end gap-3 pt-2">
          <PrimaryButton type="button" onClick={handleSave} loading={saving} className="!w-auto shrink-0 px-5">
            Save Changes
          </PrimaryButton>
        </div>
      )}
    </div>
  )
}
