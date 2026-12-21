// Inline status line: a small colored dot + a message. Used for transient form
// feedback like "Account created" (success) or validation hints (error).
const TONES = {
  success: { text: "text-success", dot: "bg-success" },
  error: { text: "text-danger", dot: "bg-danger" },
}

export default function StatusMessage({ tone = "success", className = "", children }) {
  const t = TONES[tone] ?? TONES.success
  return (
    <span className={`flex items-center gap-1.5 text-sm ${t.text} ${className}`}>
      <span className={`h-2 w-2 rounded-full ${t.dot}`} />
      {children}
    </span>
  )
}
