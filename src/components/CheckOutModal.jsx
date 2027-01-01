import { useState } from "react"
import Modal from "./Modal"
import PaymentSummary from "./PaymentSummary"
import Dropdown from "./Dropdown"
import SegmentedTabs from "./SegmentedTabs"
import { CurrencyInput, TextInput } from "./FormControls"
import PrimaryButton from "./PrimaryButton"
import SecondaryButton from "./SecondaryButton"
import Skeleton from "./Skeleton"
import ErrorMessage from "./ErrorMessage"
import {
  useGetBookingQuery,
  useAddBookingChargeMutation,
  useAddBookingPaymentMutation,
  useCheckOutBookingMutation,
} from "../store/apiSlice"
import { PAYMENT_METHOD_OPTIONS } from "../lib/paymentMethods"

// Check-Out's Full & Final settlement — PRD.md §4.5 "calculate additional
// charges" / "process checkout". Two previously-unwired ledger actions, both
// live here: Add Charge (minibar, damages, late checkout, room service —
// anything beyond room rent) pushes the total up; Record Payment collects
// against whatever the balance is at that moment, so a charge added here
// immediately shows up in what's still owed before the guest leaves. Fetches
// the booking live (not the row snapshot the table passed in) so both
// figures update immediately — both mutations invalidate this exact
// booking's cache tag.
export default function CheckOutModal({ bookingId, onClose }) {
  const { data, isLoading } = useGetBookingQuery(bookingId)
  const booking = data?.booking

  const [chargeLabel, setChargeLabel] = useState("")
  const [chargeAmount, setChargeAmount] = useState("")
  const [chargeError, setChargeError] = useState("")

  const [fullPayment, setFullPayment] = useState(true)
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("cash")
  const [note, setNote] = useState("")
  const [paymentError, setPaymentError] = useState("")

  const [addCharge, { isLoading: addingCharge }] = useAddBookingChargeMutation()
  const [addPayment, { isLoading: addingPayment }] = useAddBookingPaymentMutation()
  const [checkOutBooking, { isLoading: checkingOut }] = useCheckOutBookingMutation()

  if (isLoading || !booking) {
    return (
      <Modal title="Check Out" onClose={onClose} maxWidth="max-w-xl">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </Modal>
    )
  }

  const balanceDue = booking.balanceDue
  const amountToCollect = fullPayment ? balanceDue : Number(amount || 0)

  const handleAddCharge = async () => {
    setChargeError("")
    const label = chargeLabel.trim()
    const amountNum = Number(chargeAmount || 0)
    if (!label) return setChargeError("Enter a label for the charge (e.g. Minibar, Late Checkout).")
    if (!Number.isFinite(amountNum) || amountNum <= 0) return setChargeError("Enter a valid charge amount.")
    try {
      await addCharge({ id: booking._id, label, amount: amountNum }).unwrap()
      setChargeLabel("")
      setChargeAmount("")
    } catch (err) {
      setChargeError(err.message)
    }
  }

  const handleRecordPayment = async () => {
    setPaymentError("")
    if (!Number.isFinite(amountToCollect) || amountToCollect <= 0) return setPaymentError("Enter a valid payment amount.")
    try {
      await addPayment({ id: booking._id, amount: amountToCollect, method, note: note.trim() || undefined }).unwrap()
      setAmount("")
      setNote("")
      setFullPayment(true)
    } catch (err) {
      setPaymentError(err.message)
    }
  }

  const handleCheckOut = async () => {
    try {
      await checkOutBooking(booking._id).unwrap()
      onClose()
    } catch {
      // handled by toastMiddleware
    }
  }

  return (
    <Modal title="Check Out — Full & Final Settlement" onClose={onClose} maxWidth="max-w-xl">
      <div className="flex flex-col gap-4">
        <PaymentSummary booking={booking} />

        <div className="flex flex-col gap-3 rounded-md border border-border px-3.5 py-3">
          <div>
            <span className="text-sm font-medium text-foreground">Add Charge</span>
            <p className="text-xs text-muted">Anything beyond room rent — minibar, room service, damages, late checkout, etc.</p>
          </div>
          <div className="flex gap-2">
            <TextInput placeholder="Label (e.g. Minibar)" value={chargeLabel} onChange={(e) => setChargeLabel(e.target.value)} />
            <div className="w-32 shrink-0">
              <CurrencyInput placeholder="Amount" value={chargeAmount} onChange={(e) => setChargeAmount(e.target.value)} />
            </div>
          </div>
          {chargeError && <ErrorMessage message={chargeError} />}
          <SecondaryButton type="button" onClick={handleAddCharge} loading={addingCharge} className="!w-auto self-start px-4">
            Add Charge
          </SecondaryButton>
        </div>

        {balanceDue > 0 ? (
          <div className="flex flex-col gap-3 rounded-md border border-border px-3.5 py-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-foreground">Record Payment</span>
              <SegmentedTabs
                value={fullPayment ? "yes" : "no"}
                onChange={(v) => setFullPayment(v === "yes")}
                tabs={[
                  { value: "yes", label: "Full Payment" },
                  { value: "no", label: "Partial" },
                ]}
              />
            </div>
            {fullPayment ? (
              <p className="text-sm text-tertiary">Collecting the full balance: ₹{balanceDue.toLocaleString("en-IN")}</p>
            ) : (
              <CurrencyInput placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
            )}
            <Dropdown value={method} onChange={setMethod} options={PAYMENT_METHOD_OPTIONS} />
            <TextInput placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            {paymentError && <ErrorMessage message={paymentError} />}
            <SecondaryButton type="button" onClick={handleRecordPayment} loading={addingPayment} className="!w-auto self-start px-4">
              Record Payment
            </SecondaryButton>
          </div>
        ) : (
          <p className="text-sm font-medium text-success">Fully paid — nothing outstanding.</p>
        )}

        <div className="flex flex-col gap-3 border-t border-border pt-4">
          {balanceDue > 0 && (
            <p className="text-sm text-warning">
              Balance due: ₹{balanceDue.toLocaleString("en-IN")} — checking out now leaves this unsettled.
            </p>
          )}
          <div className="flex justify-end gap-3">
            <SecondaryButton type="button" onClick={onClose} className="!w-auto px-4">
              Cancel
            </SecondaryButton>
            <PrimaryButton type="button" onClick={handleCheckOut} loading={checkingOut} className="!w-auto px-4">
              Check Out
            </PrimaryButton>
          </div>
        </div>
      </div>
    </Modal>
  )
}
