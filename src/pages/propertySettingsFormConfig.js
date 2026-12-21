// Declarative config for Property Settings §1 "Property info & contact
// details", §2 "Check-in / check-out timings", §5 "Cancellation policy", the
// color half of §7 "Branding", §8 "Invoice configuration", §9 "Payment
// methods" and §10 "Notification preferences" (PRD.md §4.8, SCHEMA.md §4
// `properties`). §4 "Tax configuration", §6 "Rooms" and the logo half of §7
// are all dynamic/file-upload — built directly in PropertySettings.jsx, not
// here. This covers every item in PRD.md §4.8.

// Mirrors backend/src/controllers/property.controller.js TAX_TYPES.
export const TAX_TYPE_OPTIONS = [
  { value: "percentage", label: "Percentage (%)" },
  { value: "flat", label: "Flat Amount" },
]

export const propertySettingsFormConfig = {
  sections: [
    {
      title: "Property Information",
      columns: 2,
      fields: [
        { name: "name", label: "Property Name", required: true, rules: ["minLength:2", "maxLength:120"], placeholder: "ABC Hotel" },
        { name: "contactEmail", label: "Contact Email", type: "email", rules: ["email"], placeholder: "frontdesk@abchotel.com" },
        { name: "contactPhone", label: "Contact Phone", type: "phone", rules: ["phone"] },
      ],
    },
    {
      title: "Address",
      columns: 2,
      fields: [
        { name: "address.line1", label: "Address Line 1", placeholder: "Street address", colSpan: "full" },
        { name: "address.line2", label: "Address Line 2", placeholder: "Apartment, suite, etc. (optional)", colSpan: "full" },
        { name: "address.city", label: "City", placeholder: "Delhi" },
        { name: "address.state", label: "State", placeholder: "Delhi" },
        { name: "address.country", label: "Country", placeholder: "India" },
        { name: "address.postalCode", label: "Postal Code", placeholder: "110001" },
      ],
    },
    {
      title: "Check-in / Check-out",
      columns: 2,
      fields: [
        { name: "checkInTime", label: "Check-in Time", type: "time" },
        { name: "checkOutTime", label: "Check-out Time", type: "time" },
      ],
    },
    {
      title: "Cancellation Policy",
      columns: 1,
      fields: [
        {
          name: "cancellationPolicy",
          label: "Policy",
          type: "textarea",
          rows: 4,
          rules: ["maxLength:2000"],
          placeholder: "e.g. Free cancellation up to 48 hours before check-in. Cancellations within 48 hours are charged one night's stay.",
        },
      ],
    },
    {
      title: "Branding",
      columns: 2,
      fields: [{ name: "primaryColor", label: "Primary Color", type: "color", rules: ["hexColor"], placeholder: "#D97757" }],
    },
    {
      title: "Invoice Configuration",
      columns: 2,
      fields: [
        { name: "invoiceConfig.numberPrefix", label: "Invoice Number Prefix", rules: ["maxLength:20"], placeholder: "INV-" },
        { name: "invoiceConfig.startingNumber", label: "Starting Invoice Number", type: "number", min: 1, placeholder: "1001" },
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
    {
      title: "Payment Methods",
      fields: [
        { name: "paymentMethods.cash", label: "Cash", type: "toggle" },
        { name: "paymentMethods.card", label: "Card", type: "toggle" },
        { name: "paymentMethods.upi", label: "UPI", type: "toggle" },
        { name: "paymentMethods.bankTransfer", label: "Bank Transfer", type: "toggle" },
        { name: "paymentMethods.cheque", label: "Cheque", type: "toggle" },
      ],
    },
    {
      title: "Notification Preferences",
      fields: [
        { name: "notificationPreferences.newReservation", label: "New Reservation", type: "toggle" },
        { name: "notificationPreferences.cancellation", label: "Cancellation", type: "toggle" },
        { name: "notificationPreferences.checkInReminder", label: "Check-in Reminder", type: "toggle" },
        { name: "notificationPreferences.checkOutReminder", label: "Check-out Reminder", type: "toggle" },
        { name: "notificationPreferences.paymentReceived", label: "Payment Received", type: "toggle" },
      ],
    },
  ],
}
