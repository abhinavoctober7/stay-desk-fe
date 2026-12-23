// Declarative config for Property Settings §1 "Property info & contact
// details", §2 "Check-in / check-out timings" and §8 "Invoice
// configuration" (PRD.md §4.8, SCHEMA.md §4 `properties`). §4 "Tax
// configuration" and §6 "Rooms" are dynamic — built directly in
// PropertySettings.jsx, not here. §7 "Branding", §9 "Payment methods" and
// §10 "Notification preferences" aren't built.

import { INDIAN_STATES_AND_UTS } from "../lib/indianStates"
import { INDIAN_CITIES } from "../lib/indianCities"

// Mirrors backend/src/controllers/property.controller.js TAX_TYPES — "flat"
// is still accepted server-side (for any pre-existing rows), just not
// offered as a choice here.
export const TAX_TYPE_OPTIONS = [{ value: "percentage", label: "Percentage (%)" }]

export const propertySettingsFormConfig = {
  sections: [
    {
      title: "Property Information",
      columns: 1,
      fields: [
        { name: "name", label: "Property Name", required: true, rules: ["minLength:2", "maxLength:120"], placeholder: "ABC Hotel" },
      ],
    },
    {
      title: "Address",
      columns: 2,
      fields: [
        { name: "address.line1", label: "Address", placeholder: "Street address" },
        {
          name: "address.city",
          label: "City",
          type: "select",
          options: INDIAN_CITIES,
          placeholder: "Select city",
          searchable: true,
          clearable: true,
        },
        {
          name: "address.state",
          label: "State",
          type: "select",
          options: INDIAN_STATES_AND_UTS,
          placeholder: "Select state",
          searchable: true,
          clearable: true,
        },
        {
          name: "address.postalCode",
          label: "Postal Code",
          type: "digits",
          maxLength: 6,
          rules: ["numeric"],
          placeholder: "110001",
        },
      ],
    },
    {
      title: "Check-in / Check-out",
      columns: 2,
      fields: [
        { name: "checkInTime", label: "Check-in Time", type: "time", clearable: true },
        { name: "checkOutTime", label: "Check-out Time", type: "time", clearable: true },
      ],
    },
    {
      title: "Invoice Configuration",
      columns: 3,
      fields: [
        {
          name: "invoiceConfig.numberPrefix",
          label: "Invoice Number Prefix",
          rules: ["maxLength:20", "invoicePrefix"],
          placeholder: "INV-",
        },
        { name: "invoiceConfig.startingNumber", label: "Starting Invoice Number", type: "number", min: 1, placeholder: "1001" },
        {
          name: "invoiceConfig.gstNumber",
          label: "GST Number",
          rules: ["gstin"],
          maxLength: 15,
          placeholder: "07AAAAA0000A1Z5",
        },
        {
          name: "invoiceConfig.footerText",
          label: "Footer / Terms",
          type: "textarea",
          rows: 3,
          rules: ["maxLength:2000"],
          placeholder: "e.g. Thank you for staying with us! GSTIN: 07AAAAA0000A1Z5",
          colSpan: "full",
        },
      ],
    },
  ],
}
