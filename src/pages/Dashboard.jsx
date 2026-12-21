import PageHeading from "../components/PageHeading"
import ComingSoon from "../components/ComingSoon"

export default function Dashboard() {
  return (
    <>
      <PageHeading
        title="Hotel Dashboard"
        description="A quick overview of hotel operations, filterable by property and date range."
      />
      <ComingSoon
        items={[
          "Total, available, occupied, dirty and maintenance rooms",
          "Today's arrivals and departures",
          "Currently checked-in guests and upcoming reservations",
          "Today's collection and outstanding payment balance",
          "Occupancy percentage and recent hotel activities",
        ]}
      />
    </>
  )
}
