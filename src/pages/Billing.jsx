import PageHeading from "../components/PageHeading"
import ComingSoon from "../components/ComingSoon"

export default function Billing() {
  return (
    <>
      <PageHeading
        title="Billing & Payments"
        description="Handles hotel financial transactions."
      />
      <ComingSoon
        items={[
          "Reservation invoices, advance, partial and full payments",
          "Multiple payment methods and transaction history",
          "Outstanding balance calculation and applied taxes",
          "Final checkout bills, refunds and payment adjustments",
          "PDF invoice downloads; filter by date, property and status",
        ]}
      />
    </>
  )
}
