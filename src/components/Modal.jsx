import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { CloseIcon } from "./icons"

// THEME.md §Modal — centered, blurred backdrop, divided header/footer.
// `footer` is optional (e.g. the detail view's cancel-reservation modal has
// no footer, just a body with its own actions).
//
// `scrollResetKey` — for a multi-step modal (e.g. Create Booking's wizard):
// pass the current step so the body scrolls back to top on every step
// change, rather than staying wherever the previous step left it scrolled.
//
// `subHeader` — content pinned between the title bar and the scrollable
// body (e.g. a step indicator) so it stays visible while the body scrolls
// underneath it, instead of scrolling away with the rest of the content.
export default function Modal({ title, onClose, children, footer, subHeader, maxWidth = "max-w-2xl", scrollResetKey }) {
  const bodyRef = useRef(null)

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        data-modal-dialog
        className={`flex max-h-[85vh] w-full ${maxWidth} flex-col rounded-lg border border-border-strong bg-background shadow-2xl`}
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

        <div ref={bodyRef} data-modal-body className="min-h-0 overflow-y-auto px-5 py-4">{children}</div>

        {footer && <div className="border-t border-border-strong px-5 py-3.5">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}
