import PageHeading from "../components/PageHeading"
import ComingSoon from "../components/ComingSoon"

export default function UsersRoles() {
  return (
    <>
      <PageHeading
        title="Users, Roles & Audit Logs"
        description="Employees, custom roles and module-level permissions, plus activity history."
      />
      <ComingSoon
        items={[
          "Create and edit custom roles with Create/View/Edit/Delete permissions",
          "Create employees, assign roles and one or more properties",
          "Activate/deactivate users and roles; track last login",
          "Audit log of record creation and modification with old/new values",
          "Filter audit logs by user, action and date",
        ]}
      />
    </>
  )
}
