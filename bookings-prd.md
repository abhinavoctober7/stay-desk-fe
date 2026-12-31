# Bookings — Product Requirements Document

**Module:** Bookings (`frontend/src/pages/Bookings.jsx`, `frontend/src/pages/BookingDetail.jsx`)
**Status:** Implemented, as of this session's changes
**Scope of this document:** Everything built or changed in the Bookings module and its directly-owned sub-components (Booking list, Booking Detail, Create/Edit Booking, Room Transfer) during this session. Formerly called "Reservations" throughout the codebase, UI, routes, and database — renamed to "Bookings" in full this session (see §10).

---

## 1. Overview

Bookings is the hotel's core reservation lifecycle module: creating a stay, managing it through check-in, tracking payment, handling no-shows and cancellations, shifting a guest between rooms mid-stay, and closing it out at checkout. It replaced an earlier modal-based detail view with a dedicated, full-page Booking Detail screen, and grew during this session to cover the operational actions a front desk actually needs (room transfer, no-show, stay-level editing) without a separate wizard for each.

## 2. Goals

- Give front-desk staff one place to see a booking's full state — dates, rooms, guests, payment — and act on it, without hunting across a modal and a table.
- Make every lifecycle action (Edit, Cancel, Mark No-Show, Transfer Room) available exactly when it's valid, and nowhere else, so staff can't take an action that would leave real data in an inconsistent state.
- Reuse the same form (`CreateBookingModal`) across Create, Edit, and read-only View rather than maintaining three parallel implementations of "show a booking's Dates/Rooms/Guests/Payment."
- Keep the Bookings list fast to scan and filter (status tabs, free-text search, date-range **or** single-date filtering) for a property with hundreds of bookings.

## 3. Scope

### 3.1 In scope (built this session)

- Dedicated `/bookings/:id` Booking Detail page, replacing the old `ReservationDetailModal`.
- Booking lifecycle actions: Cancel, Mark No-Show, Check-In/Check-Out removal from this module (see §3.2), Room Transfer, in-page Edit.
- Guest ID capture at check-in (built, then removed — see §3.2).
- Status filter tabs split out to their own granularity (Checked Out / Cancelled / No-Show each independently selectable, not just folded into "History").
- Single-box date filter with a **Date Range / Single Date** mode toggle.
- Bookings list Actions column: icon-only Edit + View (Cancel/No-Show/Transfer Room live on the detail page only).
- In-page Edit — Edit now opens the same `/bookings/:id` page (editable), not a separate Drawer wizard.
- Full reservation → booking terminology rename (code, files, routes, database) — see §10.

### 3.2 Explicitly out of scope / removed this session

- **Check-In / Check-Out buttons** — removed from the Bookings module entirely. These belong to the dedicated Check-In/Check-Out module (`/guest-check-in-out`, currently a stub). The backend endpoints and RTK Query mutations were deliberately **kept** (not deleted) since that module will need them later.
- **Guest ID Capture card** (`CaptureGuestIdCard`) — built, then removed per explicit request, along with its now-orphaned `POST /api/guests/:id/documents` endpoint and RTK mutation.
- **Interactive ledger actions** (Add Charge / Add Discount / Record Payment forms) — removed from Booking Detail; the Payment Summary there is **read-only history** only. (The backend endpoints for these still exist and are reachable, just not wired to any current UI.)
- **Invoice generation/download** and **Split/Merge bookings** — were part of an originally-approved phased plan; neither was started this session and both remain unbuilt.

## 4. Booking Lifecycle

### 4.1 Statuses

| Status | Meaning |
|---|---|
| `confirmed` | Booked, guest hasn't arrived yet. Badge label: **Upcoming**. |
| `checked_in` | Guest is physically in the room(s). |
| `checked_out` | Stay completed normally. |
| `cancelled` | Booking cancelled — either before arrival, or (as of this session) after check-in too. |
| `no_show` | Guest never arrived for a confirmed booking whose check-in date has passed. |

"History" (as a list filter) means `checked_out ∪ cancelled ∪ no_show` — closed records, collectively. Each of those three also has its own standalone tab.

### 4.2 Action availability matrix

| Action | Upcoming (confirmed, future) | Confirmed, overdue (not checked in) | Checked In | History (closed) |
|---|:---:|:---:|:---:|:---:|
| **Edit Booking** | ✓ | ✓ | — | — |
| **Cancel Booking** | ✓ | ✓ | ✓ | — |
| **Mark No-Show** | — | ✓¹ | — | — |
| **Transfer Room** | — | — | ✓² | — |

1. Only once the scheduled check-in date has **fully passed** — not on the arrival day itself (the guest could still show up later that day), and not on a future-dated booking. Exact rule: `status === "confirmed" && checkInDate < today`.
2. Same room type only, any other active room that's genuinely free for the remaining nights (housekeeping `available` + no date conflict). The already-agreed nightly rate carries over unchanged — this is a reassignment, not a re-price.

**Edit** and **Cancel** share the same confirmed-or-checked-in eligibility (`["confirmed", "checked_in"].includes(status)` for Cancel; `status === "confirmed"` only for Edit — checked-in bookings can no longer be edited, only cancelled or transferred). Cancelling a **checked-in** booking is an explicit override of the usual "once arrived, that's a checkout, not a cancellation" rule: it erases that stay's billing/history regardless of how many nights have already been stayed, and flips the room(s) to `dirty` housekeeping (same as a real checkout would), since the room was actually occupied.

## 5. Booking Detail Page (`/bookings/:id`)

Single page, no modal. Structure, top to bottom:

1. **Header** — reservation code, guest name/phone/email, status badge, and (when `status === "confirmed"`) an **Edit Booking** button.
2. **Dates, Rooms & Occupancy / Guests / Payment** — the same three sections `CreateBookingModal` shows during Create/Edit, rendered `embedded` (no Drawer chrome, no step wizard — all three stacked on one scrollable page). In view mode every field is plain text (not disabled-looking inputs); in edit mode (triggered by the Edit button) the exact same sections render with real interactive inputs and a single **Save Changes** button pinned to the bottom of the page.
3. **Room Status** (checked-in bookings only) — one row per room, each with its own **Transfer Room** button (right-aligned) and, if the booking has been transferred one or more times, a **"Transfer history: Room X → Room Y → Room Z"** trail built from the booking's history log.
4. **Payment Summary** — read-only: room charges, CGST/SGST, any charges/discounts already on the ledger, total, amount paid, payment due, and a payment history list. No interactive add-charge/add-discount/record-payment controls (see §3.2).
5. **Action row** (right-aligned) — Mark No-Show and/or Cancel Booking, gated per §4.2. Cancelling asks for an optional reason via an inline textarea before confirming.

Editing (`isEditing` true) hides the Room Status/Payment Summary/action-row sections so the page reads as a focused edit form, not a mixed view+edit screen.

## 6. Create / Edit Booking (`CreateBookingModal`)

One component, three modes via props:

| Mode | `viewOnly` | `embedded` | Chrome |
|---|---|---|---|
| Create (list's "+ New Booking") | `false` | `false` | Side Drawer, 3-step wizard (Dates/Rooms/Occupancy → Guests → Payment), Back/Next/Save footer |
| View (unused directly — folded into Booking Detail's default render) | `true` | `true` | No chrome, all 3 sections stacked, plain-text fields |
| Edit (Booking Detail's Edit Booking button) | `false` | `true` | No chrome, all 3 sections stacked, real inputs, single Save button |

Room picking reuses `RoomMultiSelect` (the same tile-grid picker) in both Create and Transfer Room — tiles show only genuinely bookable rooms (`housekeepingStatus === "available"` and no date conflict), never a grayed-out "Booked" tile, unless that room is the one already selected.

## 7. Room Transfer

- Entry point: per-room **Transfer Room** button in Booking Detail's Room Status section (not a list-level action).
- Candidate rooms: same room type as the room being vacated, any other active room genuinely available for the remaining nights of the stay.
- Only the **nights not yet stayed** move to the new room — nights already spent keep their history against the original room (no rewriting the past).
- The nightly rate carries over unchanged.
- History is logged as `"Room <old> → Room <new>"`; Booking Detail chains consecutive transfer log entries into one oldest-to-newest trail for display.

## 8. Bookings List (`/bookings`)

- **Search** — guest name/phone, booking code, room number, room type name, status label, or total/due amount (substring match).
- **Status tabs** — All, Upcoming, Checked In, Checked Out, Cancelled, No-Show, History (combined view of the last three). Counts shown per tab, computed server-side in one request.
- **Date filter** — single input, click to open a popover with a **Date Range / Single Date** toggle.
  - *Date Range*: first click sets the start, next click sets the end and closes the popover.
  - *Single Date*: one click picks that exact day (both `from`/`to` set to it) and closes immediately — filters to bookings whose stay overlaps that one day.
  - Switching modes (either direction) clears whatever was previously picked, so a stale range doesn't show nonsensically highlighted once in Single Date mode (or vice versa).
- **Actions column** — icon-only **Edit** (pencil, confirmed bookings only) and **View** (eye, always) buttons. Clicking a row also navigates to Booking Detail; Edit navigates there pre-opened in edit mode.

## 9. API Surface

All mounted under `/api/bookings`, tenant- and property-scoped server-side.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/bookings` | Paginated list — status filter (comma-separated), search, date range, status counts for tab badges |
| `GET` | `/api/bookings/:id` | Full detail (guest, rooms, history, ledger) |
| `POST` | `/api/bookings` | Create — guest(s), rooms, dates, pricing, idempotency key |
| `PATCH` | `/api/bookings/:id` | Edit an existing confirmed booking (same body shape as create) |
| `PATCH` | `/api/bookings/:id/cancel` | Cancel — confirmed or checked-in; optional reason |
| `PATCH` | `/api/bookings/:id/no-show` | Mark no-show — confirmed only, check-in date must have passed |
| `PATCH` | `/api/bookings/:id/check-in` | Check in — not currently wired to any Bookings-module UI (reserved for the Check-In/Check-Out module) |
| `PATCH` | `/api/bookings/:id/check-out` | Check out — same as above |
| `PATCH` | `/api/bookings/:id/transfer-room` | Room Transfer — checked-in only, same room type |
| `PATCH` | `/api/bookings/:id/checkout-date` | Change checkout date — not currently wired to any UI |
| `POST` | `/api/bookings/:id/payments` | Record a payment — not currently wired to any UI |
| `POST` | `/api/bookings/:id/charges` | Add a charge — not currently wired to any UI |
| `POST` | `/api/bookings/:id/discounts` | Add a discount — not currently wired to any UI |

## 10. Reservation → Booking Rename (this session)

Every occurrence of "reservation" terminology was renamed to "booking" — code identifiers, file names, comments, routes, and the database itself:

- Files: `Reservation.js`→`Booking.js`, `reservation.controller.js`→`booking.controller.js`, `reservation.routes.js`→`booking.routes.js`, `CreateReservationModal.jsx`→`CreateBookingModal.jsx`, `ReservationsTable.jsx`→`BookingsTable.jsx`, `Reservations.jsx`→`Bookings.jsx`, `reservationOptions.js`→`bookingOptions.js`.
- Routes: `/reservations` → `/bookings` (frontend), `/api/reservations` → `/api/bookings` (backend).
- Database (live migration, verified before/after): `reservations` collection renamed to `bookings` (75 documents, indexes preserved); `reservationCode` field renamed to `bookingCode` on all documents (unique index rebuilt under the new name); `reservationId` field renamed to `bookingId` on all 35 `bookingnights` documents; the stored `"reservations"` string inside 6 Role documents' `permissions[].module` updated to `"bookings"`.
- New booking codes generate with a `BK-` prefix (was `RES-`). **Existing historical codes were left untouched** — they still read `RES-...` since rewriting real, already-referenced identifiers was judged unnecessary churn; only the generator for *future* codes changed.

## 11. Known Limitations / Not Covered

- **Invoice generation/download** (PDF) — never started.
- **Split/Merge bookings** — never started.
- **Check-In/Check-Out** as a dedicated flow (ID capture, stay extension, additional charges at checkout) — stubbed, unbuilt; the backend endpoints it will need (check-in, check-out, checkout-date change, payments/charges/discounts) already exist and are reachable, just unused by any current UI.
- **Transfer Room** does not support moving to a *different* room type (no re-pricing/proration logic exists) — same-type only, by design for now.
- **Mark No-Show** cannot be applied retroactively to an already-closed (checked-out or cancelled) booking — only to an overdue confirmed one.
