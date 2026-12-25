import { Sunburst } from "./icons"

// STAY PILOT brand lockup: coral sunburst + wordmark + tagline.
export default function Brand() {
  return (
    <>
      <Sunburst className="h-8 w-8 text-accent" />
      <div className="flex flex-col leading-none">
        <span
          className="whitespace-nowrap text-2xl font-bold tracking-tight text-foreground"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          STAY PILOT
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">
          Property Management System
        </span>
      </div>
    </>
  )
}
