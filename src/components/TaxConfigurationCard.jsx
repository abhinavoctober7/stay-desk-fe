import Card from "./Card"
import SectionHeading from "./SectionHeading"
import { TextInput } from "./FormControls"
import DeleteIconButton from "./DeleteIconButton"
import DashedAddButton from "./DashedAddButton"

// Property Settings §4 "Tax configuration" (PRD.md §4.8). Unlike
// RoomTypesCard/RoomsCard, tax config is a field embedded in the Property
// document (SCHEMA.md §4 `tax_config[]`), not its own collection — so rows
// are controlled by the parent's `values` state and saved together with
// everything else via the page's single "Save Changes" button, not an
// immediate per-row API call.
// `bare` — skip the own Card chrome (title/border) and just render a
// Section-style heading + content, for when a caller wants this visually
// merged into another bordered box (e.g. folded into Invoice Configuration's
// Form as its `footer`, on the Tax & Invoicing step) instead of its own
// separate card.
export default function TaxConfigurationCard({ taxConfig, taxTypeOptions, onAddRow, onRemoveRow, onUpdateRow, bare = false }) {
  const content = (
    <div className="flex flex-col gap-3">
      {taxConfig.map((tax, index) => (
        <div key={index} className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <TextInput
              placeholder="Tax name (e.g. GST)"
              value={tax.name}
              onChange={(e) => onUpdateRow(index, "name", e.target.value)}
            />
          </div>
          <div className="w-28 shrink-0">
            <TextInput
              type="number"
              min="0"
              placeholder="Rate"
              value={tax.rate}
              onChange={(e) => onUpdateRow(index, "rate", e.target.value)}
            />
          </div>
          {/* Only "Percentage" is offered (propertySettingsFormConfig.js),
              so this is a static label, not an interactive dropdown with
              a single dead-end choice. */}
          <div className="flex h-10 w-40 shrink-0 items-center rounded-md border border-border bg-input-bg px-3.5 text-[15px] font-medium text-input-text">
            {taxTypeOptions.find((o) => o.value === tax.type)?.label ?? taxTypeOptions[0]?.label}
          </div>
          <DeleteIconButton label="Remove tax" onClick={() => onRemoveRow(index)} />
        </div>
      ))}

      <DashedAddButton onClick={onAddRow}>+ Add Tax</DashedAddButton>
    </div>
  )

  if (bare) {
    return (
      <>
        <SectionHeading title="Tax Configuration" className="mb-5" />
        {content}
      </>
    )
  }

  return <Card title="Tax Configuration">{content}</Card>
}
