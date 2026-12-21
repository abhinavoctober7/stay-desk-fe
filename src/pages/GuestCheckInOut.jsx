import PageHeading from "../components/PageHeading"
import ComingSoon from "../components/ComingSoon"

export default function GuestCheckInOut() {
  return (
    <>
      <PageHeading
        title="Guest Check-in / Check-out"
        description="Manages guest arrivals and departures."
      />
      <ComingSoon
        items={[
          "Today's expected arrivals and reservation/guest details",
          "Guest identification capture and room assignment",
          "Currently checked-in guests and stay extensions",
          "Additional charges calculation",
          "Checkout processing, final invoices and stay history",
        ]}
      />
    </>
  )
}
