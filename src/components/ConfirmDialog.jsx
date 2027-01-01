import Modal from "./Modal"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"

// Generic "are you sure?" modal — for a destructive action (delete, remove)
// that shouldn't fire on a single click. `onConfirm`/`onCancel` are plain
// callbacks; `loading` disables both buttons and spins the confirm one
// while the action is in flight.
export default function ConfirmDialog({
  title = "Are you sure?",
  message,
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
  loading = false,
  danger = true,
  maxWidth = "max-w-sm",
}) {
  return (
    <Modal title={title} onClose={onCancel} maxWidth={maxWidth}>
      <div className="flex flex-col gap-4">
        {message && <p className="text-sm text-tertiary">{message}</p>}
        <div className="flex gap-3">
          <SecondaryButton type="button" onClick={onCancel} disabled={loading} className="!w-auto flex-1">
            Cancel
          </SecondaryButton>
          <PrimaryButton
            type="button"
            onClick={onConfirm}
            loading={loading}
            className={`!w-auto flex-1 ${danger ? "!bg-danger hover:!bg-danger-hover" : ""}`}
          >
            {confirmLabel}
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  )
}
