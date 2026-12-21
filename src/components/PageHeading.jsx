// Standard page title block: name + one-line description from the PRD module list.
export default function PageHeading({ title, description }) {
  return (
    <div className="mb-6 border-b border-border pb-4">
      <h1 className="text-lg font-semibold tracking-tight text-foreground">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
    </div>
  )
}
