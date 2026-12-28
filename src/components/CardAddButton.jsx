// Compact "+ Add X" action for a Card's title row (Card's `actions` slot) —
// same solid-accent look as the Bookings page's "+ New Booking" button,
// sized down to fit alongside a card title instead of a full page header.
// Replaces the full-width dashed "+ Add X" button that used to sit below a
// card's list; use this consistently for any card listing manageable items.
export default function CardAddButton({ onClick, children, disabled = false, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-10 shrink-0 items-center justify-center rounded-md bg-accent px-4 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  )
}
