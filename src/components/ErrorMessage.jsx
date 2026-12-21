// Inline form error banner. Renders nothing when there's no message.
export default function ErrorMessage({ message }) {
  if (!message) return null
  return (
    <p className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  )
}
