// Two-character initials from a person's name: first letters of the first two
// words, or the first two characters when it's a single word.
function initials(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const chars =
    words.length > 1
      ? words.slice(0, 2).map((w) => w[0])
      : (words[0] ?? "").slice(0, 2).split("")
  return chars.join("").toUpperCase()
}

export default function Avatar({ name = "", className = "" }) {
  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-background ${className}`}
    >
      {initials(name) || "?"}
    </div>
  )
}
