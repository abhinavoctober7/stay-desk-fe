import Brand from "./Brand"

// Shared top bar: STAY PILOT brand lockup on the left, an optional centered
// slot (e.g. the property switcher), and optional actions on the right.
// A 3-column grid (rather than flex `justify-between`) keeps `center` truly
// centered regardless of how wide the left/right content is.
export default function Header({ center = null, actions = null, className = "" }) {
  return (
    <header
      className={`grid grid-cols-3 items-center border-b border-border px-7 py-3 ${className}`}
    >
      <div className="flex items-center gap-2.5 justify-self-start">
        <Brand />
      </div>
      <div className="justify-self-center">{center}</div>
      <div className="flex items-center gap-2.5 justify-self-end">{actions}</div>
    </header>
  )
}
