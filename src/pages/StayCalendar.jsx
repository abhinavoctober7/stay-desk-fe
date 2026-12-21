import PageHeading from "../components/PageHeading"
import ComingSoon from "../components/ComingSoon"

export default function StayCalendar() {
  return (
    <>
      <PageHeading
        title="Stay Calendar"
        description="A visual representation of room occupancy across different dates."
      />
      <ComingSoon
        items={[
          "Rooms against a date-based calendar with booking blocks",
          "Guest names and reservation references on each block",
          "Occupied, available and blocked periods",
          "Filter by property, room type and room",
          "Daily, weekly and monthly views; conflicting allocations prevented",
        ]}
      />
    </>
  )
}
