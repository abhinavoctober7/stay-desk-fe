# MongoDB Schema Design

## Multi-Tenant Property Management System (PMS)

This document defines the MongoDB collection structure for the PMS. Each collection below specifies fields, types, relationships (embed vs. reference), and indexes. Design follows these principles:

- **Tenant isolation:** Every tenant-owned document carries a `tenant_id` field, indexed and enforced at the query layer.
- **Embed when data is owned, bounded, and always read together** (e.g., room allocations inside a reservation).
- **Reference when data is shared, grows unboundedly, or is queried independently** (e.g., a property referenced by many reservations).
- All `_id` fields are MongoDB `ObjectId` unless noted otherwise.

---

## 1. `tenants`

Hotel business accounts. Root of the tenant hierarchy.

```js
{
  _id: ObjectId,
  name: String,                // "ABC Hospitality"
  owner_user_id: ObjectId,     // ref: users
  status: String,              // "active" | "suspended" | "disabled"
  contact_email: String,
  contact_phone: String,
  billing_address: {
    line1: String,
    line2: String,
    city: String,
    state: String,
    country: String,
    postal_code: String
  },
  settings: {
    default_currency: String,  // "INR", "USD"
    default_timezone: String
  },
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ status: 1 }`

---

## 2. `subscription_plans`

SaaS pricing plans. Not tenant-scoped — managed by platform Super Admin.

```js
{
  _id: ObjectId,
  name: String,                 // "Starter" | "Professional" | "Enterprise"
  billing_cycle: String,        // "monthly" | "annual"
  price: Number,
  currency: String,
  limits: {
    max_properties: Number,     // -1 = unlimited
    max_users: Number,
    max_rooms: Number
  },
  features: {
    advanced_reports: Boolean,
    audit_logs: Boolean,
    ota_integration: Boolean
  },
  is_active: Boolean,
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ name: 1 }` unique

---

## 3. `tenant_subscriptions`

Subscription record linking a tenant to a plan.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,          // ref: tenants
  plan_id: ObjectId,            // ref: subscription_plans
  status: String,               // "trialing" | "active" | "past_due" | "expired" | "cancelled"
  trial_ends_at: Date,
  current_period_start: Date,
  current_period_end: Date,
  grace_period_ends_at: Date,
  payment_history: [            // embedded — bounded, always read with subscription
    {
      amount: Number,
      currency: String,
      paid_at: Date,
      method: String,
      reference: String
    }
  ],
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1 }` · `{ status: 1, current_period_end: 1 }`

---

## 4. `properties`

Hotel properties under a tenant.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,          // ref: tenants
  name: String,                 // "ABC Hotel Delhi"
  address: {
    line1: String,
    city: String,
    state: String,
    postal_code: String
  },
  check_in_time: String,        // "14:00"
  check_out_time: String,       // "11:00"
  currency: String,
  invoice_config: {              // defaults for the eventual Invoices module (§12) —
    number_prefix: String,       // "INV-" — not invoices themselves
    starting_number: Number,
    footer_text: String,
    gst_number: String           // 15-char GSTIN, validated server-side
  },
  status: String,               // "active" | "inactive"
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1 }` · `{ tenant_id: 1, status: 1 }`

---

## 5. `users`

Platform and tenant user accounts.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,          // null for platform-level users (Super Admin, Support Admin)
  name: String,
  phone: String,                // E.164 — the login credential; verified via OTP, no password
  phone_verified: Boolean,
  email: String,                // optional, secondary contact — not used for login
  level: String,                // "platform" | "tenant"
  roles: [ObjectId],            // ref: roles — embedded array of references
  property_ids: [ObjectId],     // ref: properties — properties this user can access
  status: String,               // "active" | "disabled"
  last_login_at: Date,
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ phone: 1 }` unique · `{ email: 1 }` unique, sparse · `{ tenant_id: 1 }` · `{ tenant_id: 1, property_ids: 1 }`

> **Design note:** `user_roles` and `user_properties` (SQL junction tables) are collapsed into embedded arrays (`roles`, `property_ids`) directly on the `users` document — standard MongoDB denormalization since these are small, bounded lists always read with the user.
>
> **Auth note:** There is no `password_hash`. Login and registration both authenticate by sending a one-time code to `phone` over WhatsApp or SMS (see `otp_requests` below) — once verified, a JWT is issued via an HTTP-only cookie (PRD.md §9, §13).

---

## 6. `roles`

Custom roles with module-level permissions, scoped per tenant (platform roles have `tenant_id: null`).

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,          // null for platform roles
  name: String,                 // "Receptionist", "Accountant", custom names
  description: String,
  is_system_role: Boolean,      // true for built-in roles, false for tenant-custom
  permissions: [                // embedded — small, always read with the role
    {
      module: String,           // "reservations", "billing", "room_status", ...
      can_view: Boolean,
      can_create: Boolean,
      can_edit: Boolean,
      can_delete: Boolean
    }
  ],
  status: String,               // "active" | "disabled"
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1 }` · `{ tenant_id: 1, name: 1 }` unique

> **Design note:** `permissions` (separate SQL table) is embedded directly inside each role document — permissions are never queried independently of their role.

---

## 7. `room_types`

Room categories per property.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  property_id: ObjectId,        // ref: properties
  name: String,                 // "Deluxe", "Suite"
  base_price: Number,
  max_occupancy: Number,
  amenities: [String],          // embedded — "AC", "WiFi", "TV"
  description: String,
  status: String,                // "active" | "inactive"
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1, property_id: 1 }`

---

## 8. `rooms`

Individual rooms within a property.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  property_id: ObjectId,        // ref: properties
  room_type_id: ObjectId,       // ref: room_types
  room_number: String,          // unique within property
  floor: String,
  housekeeping_status: String,  // "available" | "occupied" | "dirty" | "clean" | "maintenance"
  status: String,               // "active" | "inactive"
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1, property_id: 1, room_number: 1 }` unique · `{ property_id: 1, housekeeping_status: 1 }`

> **Design note:** `room_amenities` (SQL table) is embedded as a string array on `room_types` rather than a normalized join. Capacity/amenities live only on the room type, not per-room — a room doesn't override either.

---

## 9. `guests`

Guest profiles, reusable across reservations.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  name: String,
  email: String,
  phone: String,
  nationality: String,
  documents: [                  // embedded — "guest_documents" collapsed in
    {
      type: String,             // "passport" | "national_id" | "driving_license"
      number: String,
      issuing_country: String,
      file_url: String,
      verified: Boolean
    }
  ],
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1, phone: 1 }` · `{ tenant_id: 1, email: 1 }`

---

## 10. `reservations`

Core reservation document. Room allocations embedded; check-in/check-out tracked as embedded sub-objects since they are 1:1 with a reservation-room allocation.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  property_id: ObjectId,         // ref: properties
  reservation_code: String,      // unique, human-readable reference
  guest_id: ObjectId,            // ref: guests (primary guest)
  status: String,                // "confirmed" | "checked_in" | "checked_out" | "cancelled"
  check_in_date: Date,
  check_out_date: Date,
  rooms: [                       // embedded — "reservation_rooms" collapsed in
    {
      room_id: ObjectId,         // ref: rooms
      room_type_id: ObjectId,    // ref: room_types
      nightly_rate: Number,
      guest_ids: [ObjectId],     // additional guests in this room
      check_in: {                // embedded "check_ins"
        actual_datetime: Date,
        checked_in_by: ObjectId // ref: users
      },
      check_out: {               // embedded "check_outs"
        actual_datetime: Date,
        checked_out_by: ObjectId // ref: users
      }
    }
  ],
  pricing: {
    subtotal: Number,
    tax_amount: Number,           // GST on room rent (SAC 996311) — fixed government slab, not a
                                   // per-property setting: 5% at/below ₹7,500/night, 18% above,
                                   // decided per room per night and summed (reservation.controller.js)
    total_amount: Number,         // subtotal + tax_amount + sum(charges) - sum(discounts)
    currency: String
  },
  advance_paid: Number,
  balance_due: Number,
  payments: [                    // embedded — "Cash In" ledger, additional payments after creation
    {
      amount: Number,
      method: String,            // "cash" | "upi" | "card" | "bank_transfer" | "other"
      note: String,
      recorded_at: Date,
      recorded_by: ObjectId      // ref: users
    }
  ],
  charges: [                     // embedded — ad-hoc post-booking charges (room service, late checkout, ...)
    { label: String, amount: Number, added_at: Date }
  ],
  discounts: [                   // embedded — ad-hoc post-booking discounts
    { label: String, amount: Number, added_at: Date }
  ],
  cancellation_reason: String,
  created_by: ObjectId,          // ref: users
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1, property_id: 1 }` · `{ reservation_code: 1 }` unique · `{ property_id: 1, check_in_date: 1, check_out_date: 1 }` · `{ "rooms.room_id": 1, check_in_date: 1, check_out_date: 1 }` (for overlap/availability checks)

> **Design note:** `reservation_rooms`, `check_ins`, and `check_outs` (three separate SQL tables) are embedded as a `rooms[]` array on the reservation — they are always created, read, and updated together with the reservation and never queried independently at scale. `payments`/`charges`/`discounts` follow the same reasoning for the Booking Module's payment ledger — they're 1:1 with their reservation and always read alongside it, unlike the dedicated `payments` collection below (§11), which remains unbuilt and would be for reporting that spans reservations/date ranges.

---

## 11. `payments`

Payment transactions. Kept as a separate collection (referenced, not embedded) since payments can accumulate independently and are queried across reservations/date ranges for reporting.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  property_id: ObjectId,
  reservation_id: ObjectId,      // ref: reservations
  amount: Number,
  currency: String,
  method: String,                // "cash" | "card" | "upi" | "bank_transfer" | "gateway"
  type: String,                  // "advance" | "partial" | "full" | "refund"
  status: String,                // "pending" | "completed" | "failed" | "refunded"
  gateway_reference: String,
  recorded_by: ObjectId,         // ref: users
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1, property_id: 1, created_at: -1 }` · `{ reservation_id: 1 }`

---

## 12. `invoices`

Generated invoice documents, referencing a reservation and its payments.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  property_id: ObjectId,
  reservation_id: ObjectId,      // ref: reservations
  invoice_number: String,        // unique, sequential per tenant/property
  line_items: [                  // embedded — bounded, specific to this invoice
    { description: String, amount: Number, quantity: Number }
  ],
  subtotal: Number,
  tax_amount: Number,
  total_amount: Number,
  amount_paid: Number,
  balance_due: Number,
  currency: String,
  pdf_url: String,
  issued_at: Date,
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1, invoice_number: 1 }` unique · `{ reservation_id: 1 }`

---

## 13. `audit_logs`

System-wide activity history. High write volume, append-only — kept as its own collection.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  property_id: ObjectId,
  user_id: ObjectId,             // ref: users
  action: String,                // "create" | "update" | "delete" | "login" | ...
  module: String,                // "reservations", "payments", "users", ...
  entity_id: ObjectId,           // id of the affected document
  old_value: Object,              // snapshot before change
  new_value: Object,              // snapshot after change
  ip_address: String,
  created_at: Date
}
```

**Indexes:** `{ tenant_id: 1, created_at: -1 }` · `{ tenant_id: 1, user_id: 1, created_at: -1 }` · `{ entity_id: 1 }`

Consider a TTL index or periodic archival to cold storage once volume grows.

---

## 14. `notifications`

System notifications sent to users.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  user_id: ObjectId,             // ref: users (recipient)
  type: String,                  // "subscription_expiry" | "reservation_update" | ...
  title: String,
  message: String,
  read: Boolean,
  created_at: Date
}
```

**Indexes:** `{ user_id: 1, read: 1, created_at: -1 }`

---

## 15. `integrations`

External integration configurations (OTA, payment gateways), per tenant/property.

```js
{
  _id: ObjectId,
  tenant_id: ObjectId,
  property_id: ObjectId,
  provider: String,               // "booking.com", "razorpay", "stripe", ...
  type: String,                   // "ota" | "payment_gateway"
  credentials: {                  // encrypted at rest
    api_key: String,
    api_secret: String
  },
  settings: Object,
  status: String,                 // "active" | "inactive"
  created_at: Date,
  updated_at: Date
}
```

**Indexes:** `{ tenant_id: 1, property_id: 1, provider: 1 }` unique

---

## 16. `otp_requests`

Ephemeral one-time-password challenges for phone-based registration and login (PRD.md §13 — no passwords are stored). Short-lived by design — a TTL index expires documents shortly after `expires_at`.

```js
{
  _id: ObjectId,
  phone: String,                  // E.164 — not necessarily an existing user yet (registration case)
  code_hash: String,              // hashed OTP, never stored in plaintext
  channel: String,                // "whatsapp" | "sms"
  purpose: String,                // "registration" | "login"
  attempts: Number,               // failed-verify counter, for lockout
  expires_at: Date,               // typically now + 5 minutes
  consumed_at: Date,              // set once successfully verified; prevents replay
  created_at: Date
}
```

**Indexes:** `{ phone: 1, purpose: 1 }` · `{ expires_at: 1 }` TTL (`expireAfterSeconds: 0`)

> **Design note:** Not referenced by any other collection — it's a transient security artifact, not a business record. Rate-limiting (max requests per phone per hour) and resend cooldowns are enforced at the application layer using this collection's `created_at`/`phone` history.

---

## Summary: SQL Tables → MongoDB Collections

| Original SQL Table | MongoDB Treatment |
|---|---|
| `tenants` | Collection |
| `subscription_plans` | Collection |
| `tenant_subscriptions` | Collection (payment_history embedded) |
| `properties` | Collection |
| `users` | Collection |
| `roles` | Collection |
| `permissions` | **Embedded** in `roles.permissions[]` |
| `user_roles` | **Embedded** in `users.roles[]` |
| `user_properties` | **Embedded** in `users.property_ids[]` |
| `room_types` | Collection |
| `rooms` | Collection |
| `room_amenities` | **Embedded** in `room_types.amenities[]` |
| `reservations` | Collection |
| `reservation_rooms` | **Embedded** in `reservations.rooms[]` |
| `guests` | Collection |
| `guest_documents` | **Embedded** in `guests.documents[]` |
| `check_ins` | **Embedded** in `reservations.rooms[].check_in` |
| `check_outs` | **Embedded** in `reservations.rooms[].check_out` |
| `payments` | Collection (referenced) |
| `invoices` | Collection (referenced) |
| `audit_logs` | Collection (append-only) |
| `notifications` | Collection |
| `integrations` | Collection |
| `otp_requests` | Collection (ephemeral, TTL-indexed) |
