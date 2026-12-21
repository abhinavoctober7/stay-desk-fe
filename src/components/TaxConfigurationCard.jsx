import Card from "./Card"
import Dropdown from "./Dropdown"
import { TextInput } from "./FormControls"
import DeleteIconButton from "./DeleteIconButton"
import DashedAddButton from "./DashedAddButton"

// Property Settings §4 "Tax configuration" (PRD.md §4.8). Unlike
// RoomTypesCard/RoomsCard, tax config is a field embedded in the Property
// document (SCHEMA.md §4 `tax_config[]`), not its own collection — so rows
// are controlled by the parent's `values` state and saved together with
// everything else via the page's single "Save Changes" button, not an
// immediate per-row API call.
export default function TaxConfigurationCard({ taxConfig, taxTypeOptions, onAddRow, onRemoveRow, onUpdateRow }) {
  return (
    <Card title="Tax Configuration">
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
            <Dropdown
              className="w-40 shrink-0"
              value={tax.type}
              onChange={(v) => onUpdateRow(index, "type", v)}
              options={taxTypeOptions}
              placement="top"
            />
            <DeleteIconButton label="Remove tax" onClick={() => onRemoveRow(index)} />
          </div>
        ))}

        <DashedAddButton onClick={onAddRow}>+ Add Tax</DashedAddButton>
      </div>
    </Card>
  )
}
