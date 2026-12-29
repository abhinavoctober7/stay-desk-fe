// Same badge shape as EditIconButton (rounded-md, px-2 py-0.5, text-[11px])
// — every row-level quick action should read as a sibling of the others,
// just tinted by its own tone. Generic over label/tone rather than one
// bespoke component per action (Cancel/No-Show/Transfer Room etc.), so a
// new row action doesn't mean a new near-duplicate file.
const TONE_CLASSES = {
  accent: "bg-accent/12 text-accent hover:bg-accent/20",
  danger: "bg-danger/12 text-danger hover:bg-danger/20",
  warning: "bg-warning/15 text-warning hover:bg-warning/25",
}

export default function ActionBadgeButton({ onClick, label, Icon, tone = "accent", title, className = "", disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={title ?? label}
      title={title ?? label}
      className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${TONE_CLASSES[tone]} ${className}`}
    >
      {Icon && <Icon className="h-3 w-3" />}
      {label}
    </button>
  )
}
