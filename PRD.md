# Product Requirements Document (PRD)

## Multi-Tenant Property Management System (PMS)

**Product Type:** B2B SaaS
**Target Customers:** Hotels
**Frontend:** React.js
**Backend:** Node.js + Express.js
**Database:** MongoDB
**Deployment:** EC2

---

## Primary Objective

Build a centralized PMS platform that allows multiple independent hotel businesses to manage their operations while maintaining strict data isolation, property-level access control, and centralized SaaS administration.

---

## 1. Product Vision

The goal is to develop a scalable, multi-tenant PMS that provides hotel owners with a centralized dashboard to manage their complete hospitality operations.

The platform should support:

- Multiple hotel businesses (tenants)
- Multiple properties under a single tenant
- Multiple users with different permissions
- Centralized room and reservation management
- Guest check-in and check-out
- Payment and billing management
- Operational reporting and analytics
- Subscription and tenant management
- Future OTA integrations

### Example Hierarchy

```
Central PMS Platform (One SaaS application)
└── Platform Super Admin — manages tenants, plans, subscriptions, platform settings
    ├── Tenant A — Hotel Group A
    │   ├── Property A1
    │   └── Property A2
    ├── Tenant B — Hotel Group B
    │   ├── Property B1
    │   └── Property B2
    └── Tenant C — Hotel Group C
        ├── Property C1
        └── Property C2
```

Each tenant has independent data, users, properties, and configurations.

---

## 2. Multi-Tenant Architecture Requirements

This is the most important part of the product.

A tenant represents an independent hotel business or hospitality organization. Each tenant can have multiple properties.

| Level | Example |
|---|---|
| Platform | PMS SaaS |
| Tenant A | ABC Hospitality |
| Property A1 | ABC Hotel Delhi |
| Property A2 | ABC Resort Jaipur |
| Tenant B | XYZ Hospitality |
| Property B1 | XYZ Hotel Mumbai |

### 2.1 Tenant Management

- Register new hotel businesses on the platform
- Create a unique tenant account for each business
- Assign a unique tenant ID
- Maintain independent tenant information
- Configure tenant-specific settings
- Enable or disable tenant accounts
- Manage subscription plans
- Track tenant registration and activity
- Suspend tenants for expired subscriptions or policy violations

### 2.2 Property Management

Each tenant should be able to:

- Create multiple hotel properties
- Maintain individual property details
- Configure property addresses and contact information
- Add property-specific rooms and room types
- Configure check-in and check-out timings
- Configure taxes, currencies, and payment settings
- Assign employees to individual properties
- Switch between properties from a common dashboard

### 2.3 Data Isolation

This requirement is mandatory.

- Tenant A must never access Tenant B's data
- Users should only access properties assigned to them
- All tenant-owned database records must have tenant identification
- Backend APIs must validate tenant access on every request
- Unauthorized cross-tenant access must be blocked
- Tenant data should remain isolated in reports, exports, and background jobs

**Recommended initial approach:** Shared MongoDB database with shared collections and a `tenant_id` field on every tenant-owned document, combined with mandatory query-layer tenant scoping (e.g., Mongoose middleware/plugins enforcing `tenant_id` on every read/write) and backend authorization.

---

## 3. User Roles and Access Management

The platform should support two levels of administration.

### 3.1 Platform-Level Roles

| Role | Responsibilities |
|---|---|
| Super Admin | Complete platform management |
| Support Admin | Tenant support and troubleshooting |
| Finance Admin | Subscription and payment management |

### 3.2 Tenant-Level Roles

| Role | Responsibilities |
|---|---|
| Hotel Owner | Complete access to their hotel business |
| Property Admin | Manage assigned properties |
| Manager | Manage hotel operations |
| Receptionist | Reservations and guest check-ins |
| Accountant | Billing and payment records |
| Housekeeping Staff | Room cleaning and room status |
| Custom Role | Permissions configured by tenant admin |

The system should provide:

- Role creation and management
- User creation and management
- Property-level user assignment
- Module-level permission configuration
- View, Create, Edit, and Delete permissions
- User activation and deactivation
- Login and session management
- Audit logs for important activities

**Implementation note (registration vs. invitation):** Self-service registration always creates a brand-new tenant, and the phone number that completes it becomes the permanent **Admin** (full permissions, all modules, all properties) of that tenant. Inviting a teammate into an *existing* tenant (Property Admin, Manager, Receptionist, etc.) must be a separate flow that creates a user scoped to that tenant with a restricted role and `property_ids` — it must not reuse the registration endpoint, or every invited teammate would end up as the Admin of their own new tenant.

---

## 4. Product Modules

The product is divided into three major areas:

- **A. Platform Administration**
- **B. Hotel Operations**
- **C. Advanced Integrations**

### Module Structure

**A. Platform Administration**
1. Super Admin Dashboard
2. Tenant Management
3. Subscription & Plan Management
4. Platform Analytics & Reports

**B. Hotel Operations**
5. Hotel Dashboard
6. Room Status Management
7. Stay Calendar
8. Reservations Management
9. Guest Check-in / Check-out
10. Billing & Payments
11. Users, Roles & Audit Logs
12. Property Settings

**C. Advanced Integrations**
13. OTA Integration
14. Notifications
15. Business Analytics

### 4.1 Hotel Dashboard

Provides a quick overview of hotel operations.

- Total number of rooms
- Available rooms
- Occupied rooms
- Dirty and maintenance rooms
- Today's arrivals
- Today's departures
- Currently checked-in guests
- Upcoming reservations
- Today's collection
- Outstanding payment balance
- Occupancy percentage
- Recent hotel activities

Dashboard data should be filterable by property and date range.

### 4.2 Room Status Management

Provides a centralized view of all rooms and their current operational status.

- Display all rooms with room numbers and room types
- Show the current status of each room
- Support Available, Occupied, Dirty, Clean, and Maintenance statuses
- Allow authorized users to manually update room status
- Display room details and assigned property
- Filter rooms by floor, room type, and status
- Search rooms by room number
- Display room-related information such as capacity and amenities

Room status changes are primarily manual (authorized users clicking a status), **except** two automatic transitions tied directly to check-in/check-out (§4.5): a room is set to Occupied the moment its reservation is checked in, and to Dirty the moment it's checked out (so housekeeping must clean it before it can be marked Available again — it is never auto-set to Available). All other statuses (Clean, Maintenance, and any manual correction) remain authorized-user-only.

### 4.3 Stay Calendar

Provides a visual representation of room occupancy across different dates.

- Display rooms against a date-based calendar
- Show reservation periods using visual booking blocks
- Display guest names and reservation references
- Identify occupied, available, and blocked periods
- Navigate between previous and upcoming dates
- Filter by property, room type, and room
- Open reservation details by selecting a booking
- Highlight check-in and check-out dates
- Prevent conflicting room allocations
- Support daily, weekly, and monthly views

### 4.4 Reservations Management

Manages the complete reservation lifecycle.

- Create new reservations
- Capture guest information and contact details
- Select property, room type, and room
- Select check-in and check-out dates
- Support multiple-room reservations
- Configure nightly room pricing
- Calculate total reservation amount
- Calculate applicable taxes
- Record advance payments
- Calculate pending payment balances
- Manage reservation statuses
- Display upcoming, checked-in, and historical reservations
- Maintain reservation modification history
- Search and filter reservations
- Cancel reservations with appropriate authorization

The initial version should focus on manual reservation creation and management, without making booking-source tracking a mandatory field.

### 4.5 Guest Check-in / Check-out

Manages guest arrivals and departures.

- Display today's expected arrivals
- View reservation and guest information
- Verify guest details before check-in
- Capture guest identification details
- Assign rooms to guests
- Record actual check-in date and time
- Display currently checked-in guests
- Manage guest stay extensions
- Calculate additional charges
- Process checkout
- Generate final guest invoices
- Maintain guest check-in and checkout history

### 4.6 Billing & Payments

Handles hotel financial transactions.

- Generate reservation invoices
- Record advance payments
- Record partial and full payments
- Support multiple payment methods
- Maintain transaction history
- Calculate outstanding balances
- Apply taxes and additional charges
- Generate final checkout bills
- Handle refunds and payment adjustments
- Download invoices in PDF format
- Filter payments by date, property, and payment status

Payment gateway integration should be optional and configurable per tenant.

### 4.7 Users and Roles

**Roles**
- Create and edit custom roles
- Assign module-level permissions
- Configure Create, View, Edit, and Delete permissions
- Activate or deactivate roles

**Users**
- Create and manage employees
- Assign roles to users
- Assign one or multiple properties
- Manage user login credentials
- Activate and deactivate users
- Track last login activity

**Audit Logs**
- Record user activities
- Track record creation and modification
- Capture old and updated values for important changes
- Track user, timestamp, and property
- Filter logs by user, action, and date

### 4.8 Property Settings

Manages property-specific configurations.

- Property information and contact details
- Room and room-type management
- Room amenities and capacity
- Floor management
- Check-in and check-out timings
- Tax configurations
- Currency settings
- Payment method configuration
- Cancellation policies
- Invoice configuration
- Hotel branding and logo
- Notification preferences

---

## 5. Platform Administration Modules

### 5.1 Super Admin Dashboard

- Total registered tenants
- Active and suspended tenants
- Total properties
- Total registered users
- Active subscriptions
- Expired subscriptions
- Monthly recurring revenue (MRR)
- Annual recurring revenue (ARR)
- New tenant registrations
- Subscription renewal statistics

### 5.2 Tenant Management

- Create tenants manually
- Approve tenant registrations
- View tenant details
- Manage tenant properties
- View tenant users
- Activate and suspend tenants
- View tenant activity
- Change subscription plans
- Manage tenant-specific limits
- Access support information

### 5.3 Subscription & Plan Management

Create different subscription packages. Example:

| Feature | Starter | Professional | Enterprise |
|---|---|---|---|
| Properties | 1 | 5 | Unlimited |
| Users | 5 | 20 | Unlimited |
| Rooms | 25 | 150 | Unlimited |
| Reports | Basic | Advanced | Advanced |
| Audit Logs | Limited | Yes | Yes |
| OTA Integration | No | Optional | Optional |

The Super Admin should be able to configure these limits dynamically.

The subscription system should support:

- Monthly billing
- Annual billing
- Free trials
- Plan upgrades and downgrades
- Subscription renewals
- Payment history
- Expiry notifications
- Grace periods
- Tenant suspension after applicable policy checks

---

## 6. Core Business Workflows

### Workflow 1: Tenant Registration

```
Visit PMS Platform → Register Business → Create Tenant → Create Owner Account
→ Verify Owner Phone via OTP (WhatsApp/SMS) → Select Subscription Plan → Create First Property
→ Configure Rooms → Invite Employees → Start Hotel Operations
```

### Workflow 2: Reservation to Checkout

```
Create Reservation → Check Room Availability → Select Room → Enter Guest Details
→ Calculate Pricing and Taxes → Confirm Reservation → Guest Arrives
→ Guest Check-in → Guest Stay → Generate Final Invoice → Process Payment
→ Guest Check-out → Complete Reservation
```

### Workflow 3: Multi-Property User Access

```
User Login → Authenticate User → Identify Tenant → Load Assigned Properties
→ Select Property → Check Role Permissions → Display Authorized Modules
→ Perform Operations
```

---

## 7. Important Business Rules

| Area | Business Rule |
|---|---|
| Tenant | Every tenant has a unique tenant ID |
| Property | A tenant can own multiple properties |
| Users | Users can be assigned to multiple properties within their tenant |
| Authorization | Users cannot access unassigned properties |
| Room | Room numbers must be unique within a property |
| Reservation | Checkout date must be after check-in date |
| Availability | A room cannot have overlapping active reservations |
| Payments | Payment amount cannot exceed the permitted outstanding balance without an authorized adjustment |
| Checkout | A reservation cannot be checked out without an appropriate check-in |
| Audit | Important financial and operational changes must be logged |
| Subscription | Tenant access depends on subscription status and applicable grace period |

**Important:** Room availability (is this room bookable for a given date range) must be calculated using reservation dates and room allocation records, never read off the housekeeping status field. The housekeeping status (Available, Occupied, Dirty, Clean, Maintenance) is a separate, mostly-manual operational concept — see the two narrow automatic exceptions in §4.2.

---

## 8. Database Design

For a multi-tenant PMS, MongoDB is recommended for its flexible document schema and horizontal scalability, enabling fast iteration on tenant and property configurations. Relationships between reservations, payments, room allocations, and tenants will be enforced at the application layer (via Mongoose schemas, references, and transactions) rather than through native relational constraints.

### Initial Database Structure

| Collection | Purpose |
|---|---|
| `tenants` | Hotel business accounts |
| `tenant_subscriptions` | Tenant subscription records |
| `subscription_plans` | SaaS pricing plans |
| `properties` | Hotel properties |
| `users` | User accounts |
| `roles` | User roles |
| `permissions` | Module permissions |
| `user_roles` | User-role mapping |
| `user_properties` | Property assignments |
| `rooms` | Individual hotel rooms |
| `room_types` | Room categories |
| `room_amenities` | Room amenities |
| `reservations` | Reservation details |
| `reservation_rooms` | Room allocations |
| `guests` | Guest information |
| `guest_documents` | Guest identification records |
| `check_ins` | Check-in records |
| `check_outs` | Checkout records |
| `payments` | Payment transactions |
| `invoices` | Invoice information |
| `audit_logs` | Activity history |
| `notifications` | System notifications |
| `integrations` | External integration configurations |

### Key Relationships

- `TENANTS` owns `PROPERTIES`
- `TENANTS` subscribes `TENANT_SUBSCRIPTIONS`
- `PROPERTIES` contains `ROOMS`
- `PROPERTIES` assigns `USERS_PROPERTIES`
- `ROOM_TYPES` categorizes `ROOMS`
- `RESERVATIONS` allocates `RESERVATION_ROOMS`
- `RESERVATIONS` receives `PAYMENTS`
- `RESERVATIONS` has `CHECK_INS`
- `RESERVATIONS` generates `INVOICES`
- `USERS` generates `AUDIT_LOGS`

Every tenant-owned business table should carry a `tenant_id`. Property-specific records should additionally carry `property_id` where applicable.

---

## 9. Technical Architecture

### Architecture Overview

```
Frontend Application — React.js, Vite, MUI
  (Tenant Dashboard · Super Admin · Hotel Operations)
          ↓
API Layer — Node.js, Express.js
  (Authentication · Validation · Rate Limiting)
          ↓
Business Logic Layer
  (Tenant Context · RBAC · Reservation Engine
   Payment Engine · Subscription Engine · Reporting)
          ↓
MongoDB
AWS S3 (Documents and files)
Background Jobs (Notifications and reports)
```

### Recommended Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js + Vite |
| UI | Material UI |
| State Management | Redux Toolkit |
| API | Node.js + Express.js |
| Database | MongoDB |
| Authentication | Phone + OTP (WhatsApp primary, SMS fallback) + JWT via HTTP-only cookies |
| Authorization | RBAC |
| File Storage | AWS S3 |
| Background Jobs | BullMQ |
| API Documentation | Swagger |
| Monitoring | Sentry |
| Deployment | AWS EC2 / ECS |

---

## 10. Non-Functional Requirements

### Security

- Secure authentication and authorization
- Tenant-level data isolation
- OTP generation, expiry and rate-limiting (no passwords are stored — phone number is the credential)
- HTTPS communication
- API rate limiting
- Secure file access
- Audit logging
- Protection against SQL injection and common web vulnerabilities

### Performance

- Optimized dashboard loading
- Pagination for large datasets
- Efficient database indexing
- Caching for frequently accessed data
- Avoid cross-tenant queries and unnecessary data retrieval

### Scalability

- Support increasing numbers of tenants
- Support multiple properties per tenant
- Support concurrent users
- Allow independent scaling of API and background workers

### Reliability

- Automated database backups
- Error monitoring
- Transaction management
- Recovery procedures
- Payment reconciliation

---

## 11. Development Roadmap

### Phase 1 – SaaS Foundation (Highest Priority)

- Tenant registration
- Authentication
- Tenant isolation
- Property management
- Users and roles
- Subscription foundation

### Phase 2 – Core PMS Operations

- Hotel dashboard
- Room Status Management
- Stay Calendar
- Reservations
- Guest Check-in / Check-out

### Phase 3 – Financial Management

- Billing and invoices
- Payments
- Outstanding balances
- Financial reports

### Phase 4 – SaaS Administration

- Super Admin dashboard
- Tenant Management
- Subscription Management
- Plan configuration
- Platform analytics

### Phase 5 – Advanced Features

- OTA integrations
- Advanced analytics
- Automated notifications
- Advanced reporting
- Additional integrations

---

## 12. MVP Scope and Success Metrics

### MVP Capabilities

| MVP Capability | Priority |
|---|---|
| Multi-tenant architecture | P0 |
| Tenant registration and login | P0 |
| Property management | P0 |
| User and role management | P0 |
| Room management | P0 |
| Room Status | P0 |
| Stay Calendar | P0 |
| Reservations | P0 |
| Guest Check-in / Check-out | P0 |
| Billing and Payments | P1 |
| Super Admin | P0 |
| Subscription management | P1 |
| OTA integration | P2 |
| Advanced analytics | P2 |

### Product Success Metrics

| Metric | What It Measures |
|---|---|
| Active Tenants | Number of actively using hotel businesses |
| Active Properties | Number of properties using PMS |
| Monthly Recurring Revenue | Subscription revenue |
| Occupancy Rate | Percentage of occupied rooms |
| Reservation Volume | Number of reservations |
| Check-in Completion | Successful check-in operations |
| Payment Collection | Total payments processed |
| Tenant Retention | Percentage of retained customers |

---

## 13. Critical Architectural Decisions

These decisions are finalized and binding for implementation.

1. **Tenants and properties:** One tenant can manage multiple hotels.

2. **Database architecture:** Shared MongoDB database with a `tenant_id` field on every tenant-owned document.

3. **User account structure:** One user can access multiple properties within their tenant.

4. **Tenant onboarding:** Both self-service registration and manual creation by the Super Admin are supported.

5. **Reservation management:** Manual reservations only for the initial version; no mandatory booking-source tracking.

6. **Subscription model:** Free trial plus monthly and annual paid plans.

7. **Authentication method:** Phone number + OTP (WhatsApp primary, SMS fallback) for both tenant registration and login — no passwords are collected or stored.

### Architecture Summary

The PMS is built as a multi-tenant SaaS platform from the foundation, with tenant isolation, property-level permissions, and reservation management designed properly from the beginning rather than retrofitted later.

The detailed technical specification follows from these decisions: the complete MongoDB schema is defined in `SCHEMA.md`, and the corresponding ER diagram is available in `ERD.png`. Remaining technical specification work (API endpoints, authentication flow, and backend folder structure for React.js + Node.js) proceeds from this confirmed foundation.
