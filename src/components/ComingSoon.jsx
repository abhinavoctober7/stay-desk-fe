import Card from "./Card"

// Placeholder body for modules whose UI hasn't been built yet.
export default function ComingSoon({ items = [] }) {
  return (
    <Card>
      <p className="text-sm text-muted">This module is scaffolded and ready for implementation. Planned capabilities:</p>
      <ul className="mt-3 flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2 text-sm text-tertiary">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
            {item}
          </li>
        ))}
      </ul>
    </Card>
  )
}
