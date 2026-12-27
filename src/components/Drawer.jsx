import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { CloseIcon } from "./icons"

// Same shape as Modal.jsx (title/onClose/children/footer/subHeader/scrollResetKey)
// but slides in from the right edge instead of appearing centered — for
// flows that feel more like "a panel next to your work" than an interrupting
// dialog (e.g. Create Booking). Swap `<Modal>` for `<Drawer>` with the same
// props to switch a screen between the two.
//
// `maxWidth` takes a Tailwind max-w-* class, same convention as Modal's
// `maxWidth` prop, just applied to a fixed-height side panel instead of a
// centered card.
export default function Drawer({ title, onClose, children, footer, subHeader, maxWidth = "max-w-2xl", scrollResetKey }) {
  const bodyRef = useRef(null)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
  }, [scrollResetKey])

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-end bg-black/60 transition-opacity duration-300 ${
        entered ? "opacity-100" : "opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        className={`flex h-full w-full ${maxWidth} flex-col border-l border-border-strong bg-background shadow-2xl transition-transform duration-300 ease-out ${
          entered ? "translate-x-0" : "translate-x-full"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border-strong px-5 py-3.5">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-muted transition hover:text-accent"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {subHeader && <div className="border-b border-border-strong px-5 py-3">{subHeader}</div>}

        <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && <div className="border-t border-border-strong px-5 py-3.5">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}
