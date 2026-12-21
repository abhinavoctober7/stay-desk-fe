// Declarative config for Tenant Registration — Workflow 1 in PRD.md §6:
// "Register Business → Create Tenant". Minimal-friction sign-up: just enough
// to create the tenant (SCHEMA.md `tenants`) and the owner/Admin user
// (SCHEMA.md `users`). Email, currency/timezone etc. are filled in later
// inside the app (Property Settings, PRD.md §4.8).
export const tenantRegisterFormConfig = {
  sections: [
    {
      columns: 2,
      fields: [
        { name: "ownerName", label: "Admin Name", required: true, rules: ["minLength:2", "maxLength:120"], placeholder: "Your full name" },
        { name: "contactPhone", label: "Contact Phone", type: "phone", required: true, rules: ["phone"] },
        { name: "name", label: "Property Name", required: true, rules: ["minLength:2", "maxLength:120"], placeholder: "ABC Hotel", colSpan: "full" },
      ],
    },
  ],
}
