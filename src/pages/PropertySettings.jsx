import { useEffect, useState, useCallback } from "react"
import Form, { setPath } from "../components/Form"
import PrimaryButton from "../components/PrimaryButton"
import ErrorMessage from "../components/ErrorMessage"
import StatusMessage from "../components/StatusMessage"
import RoomTypesCard from "../components/RoomTypesCard"
import RoomsCard from "../components/RoomsCard"
import LogoCard from "../components/LogoCard"
import TaxConfigurationCard from "../components/TaxConfigurationCard"
import CreatePropertyCard from "../components/CreatePropertyCard"
import { validateForm } from "../lib/validators"
import { api } from "../lib/api"
import { useProperty } from "../lib/PropertyContext"
import { propertySettingsFormConfig, TAX_TYPE_OPTIONS } from "./propertySettingsFormConfig"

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

// Property Settings §1 "Property info & contact details", §2 "Check-in /
// check-out timings", §4 "Tax configuration", §5 "Cancellation policy", §6
// "Room & room-type management", §7 "Branding", §8 "Invoice configuration",
// §9 "Payment methods" and §10 "Notification preferences" (PRD.md §4.8) —
// every item in the Property Settings module.
//
// Room types/rooms (RoomTypesCard/RoomsCard) and the logo (LogoCard) are
// separate from the Property document's own fields — each add/delete/upload
// hits the API immediately via its own `onChange`/reload, independent of
// this page's single "Save Changes" button (which only covers the fields in
// `values`, e.g. name/address/tax/cancellationPolicy/primaryColor).
//
// PropertyContext's list is deliberately lean (name/status only, for the
// sidebar switcher) — it never carries address/contact/tax fields. This page
// fetches the full record itself via GET /api/properties/:id whenever the
// selected property changes, rather than reading those fields off the list.
export default function PropertySettings() {
  const { properties, selectedId, setSelectedId, loading: propertiesLoading, refresh } = useProperty()
  const [values, setValues] = useState(valuesFromProperty(null))
  const [loadingProperty, setLoadingProperty] = useState(true)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [roomTypes, setRoomTypes] = useState([])
  const [rooms, setRooms] = useState([])
  const [loadingRooms, setLoadingRooms] = useState(true)

  const [logoUrl, setLogoUrl] = useState(null)

  useEffect(() => {
    if (!selectedId) {
      setLoadingProperty(false)
      return
    }
    setLoadingProperty(true)
    api
      .getProperty(selectedId)
      .then(({ property }) => {
        setValues(valuesFromProperty(property))
        setLogoUrl(property.branding?.logoUrl ?? null)
        setErrors({})
        setFormError("")
        setSaved(false)
      })
      .catch((err) => setFormError(err.message))
      .finally(() => setLoadingProperty(false))
  }, [selectedId])

  const reloadRoomsData = useCallback(async () => {
    if (!selectedId) {
      setRoomTypes([])
      setRooms([])
      return
    }
    const [roomTypesRes, roomsRes] = await Promise.all([api.listRoomTypes(selectedId), api.listRooms(selectedId)])
    setRoomTypes(roomTypesRes.roomTypes)
    setRooms(roomsRes.rooms)
  }, [selectedId])

  useEffect(() => {
    setLoadingRooms(true)
    reloadRoomsData()
      .catch((err) => setFormError(err.message))
      .finally(() => setLoadingRooms(false))
  }, [reloadRoomsData])

  const handleChange = (path, value) => {
    setValues((v) => setPath(v, path, value))
    setSaved(false)
    setErrors((prev) => {
      if (!prev[path]) return prev
      const { [path]: _removed, ...rest } = prev
      return rest
    })
  }

  const addTaxRow = () => {
    setValues((v) => ({ ...v, taxConfig: [...v.taxConfig, { name: "", rate: "", type: "percentage" }] }))
    setSaved(false)
  }

  const removeTaxRow = (index) => {
    setValues((v) => ({ ...v, taxConfig: v.taxConfig.filter((_, i) => i !== index) }))
    setSaved(false)
  }

  const updateTaxRow = (index, field, value) => {
    setValues((v) => ({
      ...v,
      taxConfig: v.taxConfig.map((tax, i) => (i === index ? { ...tax, [field]: value } : tax)),
    }))
    setSaved(false)
  }

  const handleSave = async () => {
    const found = validateForm(propertySettingsFormConfig, values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError("Please fix the highlighted fields before saving.")
      return
    }

    const taxResult = sanitizeTaxConfig(values.taxConfig)
    if (taxResult.error) {
      setFormError(taxResult.error)
      return
    }

    setFormError("")
    setSaving(true)
    try {
      const { property } = await api.updateProperty(selectedId, { ...values, taxConfig: taxResult.value })
      setValues(valuesFromProperty(property))
      await refresh() // sidebar switcher label may have changed (property name)
      setSaved(true)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (propertiesLoading || loadingProperty) return null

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

  return (
    <>
      {formError && (
        <div className="mb-4">
          <ErrorMessage message={formError} />
        </div>
      )}

      <div className="space-y-4">
        <Form config={propertySettingsFormConfig} values={values} onChange={handleChange} errors={errors} />

        <LogoCard propertyId={selectedId} logoUrl={logoUrl} onChange={setLogoUrl} />

        <TaxConfigurationCard
          taxConfig={values.taxConfig}
          taxTypeOptions={TAX_TYPE_OPTIONS}
          onAddRow={addTaxRow}
          onRemoveRow={removeTaxRow}
          onUpdateRow={updateTaxRow}
        />

        <RoomTypesCard propertyId={selectedId} roomTypes={roomTypes} loading={loadingRooms} onChange={reloadRoomsData} />
        <RoomsCard propertyId={selectedId} rooms={rooms} roomTypes={roomTypes} loading={loadingRooms} onChange={reloadRoomsData} />

        <div className="flex items-center justify-end gap-3">
          {saved && <StatusMessage tone="success">Saved</StatusMessage>}
          <PrimaryButton type="button" onClick={handleSave} disabled={saving} className="sm:w-48">
            {saving ? "Saving…" : "Save Changes"}
          </PrimaryButton>
        </div>
      </div>
    </>
  )
}
