// Small pill-style tab switcher — for a handful (2-4) of equally-weighted
// views where a dropdown (Bookings' 7-tab status filter) would be overkill.
// `tabs` is [{value, label}]; `value`/`onChange` are controlled, same
// contract as Dropdown.
export default function SegmentedTabs({ tabs, value, onChange }) {
  return (
    <div className="inline-flex gap-1 rounded-lg border border-border bg-nav-surface p-1">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
            value === tab.value ? "bg-accent text-white" : "text-muted hover:text-foreground"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
