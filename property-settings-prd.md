# Property Settings — Product Requirements Document

**Module:** Property Settings (`frontend/src/pages/PropertySettings.jsx`)
**Status:** Implemented, as of this session's changes
**Scope of this document:** Everything built or changed in the Property Settings module and its directly-owned sub-components (Room Types, Rooms, Tax & Invoicing) during this session. Sidebar/layout-wide changes (sidebar collapse toggle, app-wide property persistence) are referenced only where they affect this module's own behavior (step persistence).

---

## 1. Overview

Property Settings is a 4-step wizard for configuring a single property end-to-end: basic info/address/check-in-out, room types, individual rooms, and tax/invoicing defaults. It replaces what was originally a single long form with a guided, validated, step-by-step flow, and brings Room Types and Rooms up to full CRUD (previously add/delete only) with search, filtering, bulk creation, and safety guards against deleting things still in use.

## 2. Goals

- Let a hotel admin fully configure a property's core settings without leaving a single guided flow.
- Make Room Types and Rooms first-class, editable entities (not just append-only lists).
- Prevent destructive mistakes (deleting a room type in use, deleting an occupied room, duplicate room numbers) with clear, inline feedback.
- Keep the wizard resilient to interruption — refreshing the page should not lose the user's place.
- Keep the UI visually consistent with the rest of the app (THEME.md conventions) rather than introducing one-off patterns.

## 3. Scope

### 3.1 In scope (built this session)

- 4-step wizard: **Property Details → Room Types → Rooms → Tax & Invoicing**.
- Full CRUD (create, edit, delete with guard, search/filter) for Room Types and Rooms.
- Bulk ("range") room creation.
- Merged Invoice Configuration + Tax Configuration into a single step/card.
- GST Number field with format validation.
- Regex-restricted Invoice Number Prefix.
- Tax type restricted to Percentage only (Flat Amount removed from the UI).
- Occupied-room delete protection.
- Step and selected-property persistence across a hard refresh.
- Redirect to Hotel Dashboard on completing the wizard.
- Removal of a redundant top-of-page error banner in favor of inline field errors + toasts.

### 3.2 Explicitly out of scope / removed

The following fields existed at some point this session and were **deliberately removed** (full-stack — frontend config, backend schema, controller, docs):

- Cancellation Policy
- Address Line 2, Country
- Contact Email, Contact Phone
- Branding (Primary Color, Logo upload — including the multer upload subsystem)
- Payment Methods
- Notification Preferences
- Room-level `capacity` and `amenities` (these now live only on the Room Type; a Room no longer overrides them)

These are **not** planned for reintroduction as part of this module; if needed later, treat as a new feature request.

## 4. Wizard Structure & Navigation

| Step | Label | Content |
|---|---|---|
| 0 | Property Details | Property Information, Address, Check-in/Check-out |
| 1 | Room Types | Room Types list + add/edit/delete |
| 2 | Rooms | Rooms list + add/edit/delete + search/filter |
| 3 | Tax & Invoicing | Invoice Configuration + Tax Configuration (one merged card) |

**Navigation rules:**
- The step indicator (`Stepper`) is **display-only** — clicking a step number does *not* jump to it. The only way to move between steps is the `Back` / `Save & Continue` footer buttons, so a step's own validation can't be skipped.
- `Save & Continue` validates the current step, persists it via `PATCH /api/properties/:id`, and advances to the next step on success.
- On the last step ("Tax & Invoicing"), the button reads `Save Changes`; a successful save **redirects to the Hotel Dashboard (`/`)** instead of staying on the page.
- A validation failure jumps to the first step containing an invalid field and highlights it inline (red border + message under the field) — there is no separate top-of-page error banner.
- **Persistence across refresh:** both the selected property and the current wizard step are persisted to `localStorage` (scoped per-property for the step), so reloading the page mid-wizard returns the user to the same property and the same step they were on, rather than resetting to the first property / step 0.

## 5. Step 0 — Property Details

**Property Information**
- `name` — text, required, 2–120 characters.

**Address**
- `address.line1` — free text, optional.
- `address.city` — searchable, clearable select; options are a curated list of ~145 major Indian cities.
- `address.state` — searchable, clearable select; all 28 Indian states + 8 union territories.
- `address.postalCode` — digits-only input (keystroke/paste filtered), max 6 digits.

**Check-in / Check-out**
- `checkInTime`, `checkOutTime` — custom time-picker dropdown (15-minute increments), clearable.

## 6. Step 1 — Room Types

Room types are their own collection (not embedded in the Property document) and persist immediately on add/edit/delete — they don't wait for the wizard's Save button.

**List view:** one row per room type — name (bold), a subtitle line with base price / max occupancy, and amenity chips. Each row has an eye icon (edit) and a trash icon (delete).

**Add / Edit (modal):**
- `name` — required, ≥2 characters.
- `basePrice` — number ≥ 0, optional.
- `maxOccupancy` — number ≥ 1, optional.
- `amenities` — chip-tag picker (`AmenitiesInput`): removable selected chips, one-click suggestion buttons for 14 common amenities (AC, WiFi, TV, Mini Bar, Balcony, Sea View, Room Service, Safe, Hair Dryer, Iron, Work Desk, Bathtub, Jacuzzi, Heater), plus free-text entry.

**Delete:** requires confirmation (`ConfirmDialog`). Server-side, deleting a room type that still has active rooms referencing it is **rejected** (400) with a message stating how many rooms are still attached — the room type is not deleted until those rooms are reassigned or removed.

## 7. Step 2 — Rooms

Rooms are also their own collection, persisting immediately. Requires at least one Room Type to exist first (a room must reference a type); if none exist, the step shows a message pointing back to the Room Types step instead of the room list.

**List view:** one row per room — room number (bold, no "Room " prefix), a badge for the room type name, a badge for the floor (if set). Eye icon (edit), trash icon (delete).

**Search & filter** (in the card's header, next to the "Rooms" title):
- Search box — filters by room number substring.
- Room Type filter — dropdown of all room types for this property, plus "All Room Types".
- Floor filter — dropdown of distinct floor values currently in use, plus "All Floors".

**Add (modal) — Single / Range toggle:**
- *Single mode:* `roomNumber` (required), `roomTypeId` (required), `floor` (digits-only, optional, up to 3 digits).
- *Range mode:* `from` / `to` (integers, `to ≥ from`), plus the same `roomTypeId` / `floor`. Creates one room per number in the range via a bulk endpoint, up to 500 rooms per batch. If a room number in the range already exists, creation stops at that number (whatever was created before it is kept) and the exact conflicting number is reported.

**Edit (modal):** same fields as single-mode add, pre-filled.

**Delete:** requires confirmation. **A room with `housekeepingStatus = "occupied"` cannot be deleted** — the API rejects it with "This room is occupied. Check the guest out before removing it."

**No capacity/amenities on Room** — these are read from the Room Type only; a room doesn't override them.

## 8. Step 3 — Tax & Invoicing

Invoice Configuration and Tax Configuration are rendered as a **single merged card** (one border, one set of section dividers) rather than two separate cards.

**Invoice Configuration** (one row of three fields, plus a full-width textarea):
- `invoiceConfig.numberPrefix` — letters, numbers, and hyphens only (regex-enforced both client and server side), ≤20 characters.
- `invoiceConfig.startingNumber` — positive whole number.
- `invoiceConfig.gstNumber` — must match the 15-character GSTIN format if provided (regex-validated client and server side); stored uppercased.
- `invoiceConfig.footerText` — free text, ≤2000 characters.

**Tax Configuration:**
- Rows of `name` (text), `rate` (number ≥ 0), and `type`.
- `type` is shown as a **static, non-interactive label** reading "Percentage (%)" — the UI no longer offers "Flat Amount" as a choice. (The backend still accepts `"flat"` for any pre-existing rows; it's simply not offered going forward.)
- Rows are added/removed client-side and saved together with the rest of the property on "Save Changes" (not per-row API calls, since tax config is embedded in the Property document).

## 9. API Surface

| Method | Path | Purpose |
|---|---|---|
| `PATCH` | `/api/properties/:id` | Save name/address/check-in-out/taxConfig/invoiceConfig |
| `GET` | `/api/room-types?propertyId=` | List active room types |
| `POST` | `/api/room-types` | Create a room type |
| `PATCH` | `/api/room-types/:id` | Update a room type |
| `DELETE` | `/api/room-types/:id` | Soft-delete; 400 if any active room still references it |
| `GET` | `/api/rooms?propertyId=` | List active rooms (room type populated) |
| `POST` | `/api/rooms` | Create a single room |
| `POST` | `/api/rooms/bulk` | Create a range of rooms (`from`–`to`), stops at first conflict |
| `PATCH` | `/api/rooms/:id` | Update a room |
| `DELETE` | `/api/rooms/:id` | Soft-delete; 400 if `housekeepingStatus` is `occupied` |

All endpoints are tenant- and property-scoped server-side — a request can't read or mutate another tenant's (or another property's) data by guessing an id.

## 10. Feedback & Error Handling

- **Toasts** (top-right): every mutation's outcome is colored purely by its API status — **green on success, red on error** — regardless of whether it was a create, update, or delete. Messages are Title Cased for consistency, including backend-generated error text.
- **Inline field errors:** invalid fields get a red border and a message directly beneath them; this is the only treatment for client-side validation failures (no duplicate banner).
- **Confirmation dialogs:** any delete (room type or room) requires an explicit confirm step before the API call fires.

## 11. Shared Components Introduced/Updated

- **`AmenitiesInput`** — reusable chip-tag picker (used by both Room Type add/edit).
- **`ConfirmDialog`** — generic confirm/cancel modal, used for all destructive actions in this module.
- **`DigitsInput`** — reusable digit-only text input (keystroke/paste filtered, OS shortcuts preserved); used for Floor and Postal Code.
- **`Dropdown`** — reworked to render its popover in a portal positioned from the trigger's live bounding rect, so it's never clipped inside a modal's scroll container; gained opt-in `searchable` and `clearable` props (off by default so required selects like the property switcher, tax type, and room-type picker can't be accidentally cleared).
- **`Stepper`** — now purely a progress indicator; step-jump-by-click was removed to force validation order.

## 12. Known Limitations / Not Covered

- Branding, Payment Methods, and Notification Preferences remain unbuilt (removed from scope, not deferred mid-build).
- Tax type is effectively locked to "Percentage" going forward; flat-amount taxes are a backend-only legacy possibility, not user-creatable.
- Bulk room creation is capped at 500 per request and processes sequentially (not a transaction) — a conflict stops the batch but does not roll back rooms already created in that batch.
