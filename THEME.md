# STAY PILOT — UI Theme Specification

**Vibe:** Claude.ai-style dark warm-charcoal theme. Flat, high-contrast, minimal shadows, generous rounded corners, coral accent, serif wordmark against sans-serif UI.

This is the single source of truth for UI styling in this project. Any new component or page should match the conventions below rather than inventing new colors, radii, or spacing.

---

## 1. Color Palette

CSS custom properties (`frontend/src/index.css`):

```css
:root {
  --background: #262624;   /* app background (token) */
  --surface: #30302e;      /* cards / panels / inputs */
  --surface-2: #1f1e1d;    /* sidebar / elevated dark */
  --border: #3e3e3a;
  --border-strong: #48473f;
  --foreground: #f5f4ee;   /* primary text */
  --muted: #8c8a80;        /* secondary text */
  --muted-2: #c2c0b6;      /* tertiary text */
  --accent: #d97757;       /* Claude coral */
  --accent-hover: #c45e3f;
}
```

Wired into Tailwind via `@theme inline` as `--color-background`, `--color-surface`, `--color-surface-2`, `--color-border`, `--color-foreground`, `--color-muted`, `--color-accent`, plus `--font-sans`/`--font-mono`.

### Full raw hex palette actually used

Components reference literal `bg-[#...]` / `text-[#...]` almost everywhere rather than the CSS vars above, so this table is the real ground truth for any new UI work:

| Hex | Role |
|---|---|
| `#1a1a18` | Darkest surface — app shell background, card/list/modal background, avatar text color |
| `#262624` | Secondary dark surface — login page bg, sidebar active row, dropdown menu bg, pill backgrounds |
| `#1f1e1d` | Elevated dark surface (unchecked toggle bg) |
| `#30302e` | Login card bg, input/select/dropdown trigger bg |
| `#3e3e3a` | Default border color (cards, dividers, inputs) |
| `#48473f` | Stronger border (secondary button border, add-button dashed border) |
| `#55544d` / `#56554d` | Border hover state |
| `#6a685f` | Placeholder text |
| `#8c8a80` | Muted/secondary text (labels, subtitles, icons) |
| `#a8a69b` | Expired/inactive badge text |
| `#c2c0b6` | Tertiary muted text |
| `#c9c7bd` | Body text on dark rows (list subtitles), unselected dropdown option text |
| `#cdcbc1` | Form field label text |
| `#d6d4ca` | Secondary button text |
| `#f0eee6` | Input text color |
| `#f5f4ee` | Primary foreground text (headings, active nav, values) |
| `#d97757` | Primary accent (coral) — primary buttons, active states, brand mark, focus rings, link hover |
| `#c45e3f` | Accent hover (primary button hover) |
| `#e0915b` / `#e08e72` | Suspended-status tone |
| `#e06c5b` | Danger/error (delete icons, error badges, error text, error borders) |
| `#c9584a` | Danger hover (destructive confirm button hover) |
| `#7fae7f` | Success/active/paid tone (green) |
| `#d9a557` | Warning/pending/due tone (amber) |
| `#6aa6d9` / `#8fc0e8` | Info tone (collect/action links, "info" action buttons) |

### Semantic color usage (status pills — `StatusBadge`)

```
active:      bg-[#7fae7f]/12 text-[#7fae7f]   // green
paid:        bg-[#7fae7f]/12 text-[#7fae7f]
pending:     bg-[#d9a557]/15 text-[#d9a557]   // amber
fee_pending: bg-[#d9a557]/15 text-[#d9a557]
suspended:   bg-[#e0915b]/15 text-[#e0915b]   // orange
expired:     bg-[#8c8a80]/15 text-[#a8a69b]   // gray
inactive:    bg-[#8c8a80]/15 text-[#a8a69b]
cancelled:   bg-[#e06c5b]/15 text-[#e06c5b]   // red
refunded:    bg-[#e06c5b]/15 text-[#e06c5b]
failed:      bg-[#e06c5b]/15 text-[#e06c5b]
banned:      bg-[#e06c5b]/15 text-[#e06c5b]
default:     bg-[#262624] text-[#c9c7bd]
```

Badge shape: `rounded-md px-2 py-0.5 text-[11px] font-medium`.

Action-button tone map (inline text-only buttons in detail views):

```
default: text-[#d6d4ca] hover:border-[#d97757] hover:text-[#f5f4ee]
info:    text-[#6aa6d9] hover:border-[#6aa6d9]
danger:  text-[#e06c5b] hover:border-[#e06c5b]
```

---

## 2. Typography

- **UI font:** Geist Sans (variable), fallback `Arial, Helvetica, sans-serif`. Mono variant loaded but not visibly used.
- **Brand/display font:** Serif — `font-family: Georgia, 'Times New Roman', serif` — used **only** for:
  - The "STAY PILOT" wordmark (`text-2xl font-bold tracking-tight`)
  - A page's hero greeting heading (`text-3xl`, not bold)
- **Tagline:** `text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8c8a80]`
- **Body copy sizes:** `text-xs` (11–12px, muted meta/labels), `text-sm` (14px, default body/buttons), `text-base` (16px, nav items/page titles), `text-lg` (detail page H1), `text-xl` (OTP-style digit input).
- **Field labels:** `text-sm font-medium text-[#cdcbc1]`, required asterisk in coral + "REQUIRED" badge in `text-[10px] uppercase tracking-wide text-[#8c8a80]`.
- **Section headings:** `text-base font-semibold tracking-tight text-[#f5f4ee]`.

---

## 3. Layout & Shape Conventions

- **Border radius:** `rounded-lg` (buttons, cards, modals) is the default; `rounded-md` for smaller elements (inputs, badges, icon buttons); `rounded-full` for avatars and pill badges.
- **Borders:** 1px, almost always `border-[#3e3e3a]` (or `#48473f` for emphasis); dashed borders (`border-dashed`) signal an "add row" affordance specifically — not a general placeholder style.
- **Card pattern:** `rounded-lg border border-[#3e3e3a] bg-[#1a1a18]`, header row `border-b border-[#3e3e3a] px-5 py-3` (or `py-3.5`), body padding `px-5 py-4`, list rows `divide-y divide-[#3e3e3a]`.
- **App shell:** fixed-height flex layout (`h-screen`) — header on top (`border-b`), sidebar fixed width `w-64` (`border-r`), main content scrolls independently (`overflow-y-auto`).
- **Shadows:** minimal — only `shadow-2xl` on modals and `shadow-lg shadow-black/40` on the dropdown popover. No shadows on cards/buttons (flat design).
- **Spacing scale:** page sections `space-y-4`, form grids `gap-4`, header padding `px-7 py-3`, modal padding `px-5 py-3.5` (header/footer) / `px-5 py-4` (body).
- **Transitions:** `transition` / `transition-colors` on nearly every interactive element, no custom durations (Tailwind default ~150ms).

---

## 4. Components

**Primary button:** full width, `rounded-lg bg-[#d97757] py-2.5 text-sm font-semibold text-white`, hover `bg-[#c45e3f]`, disabled `opacity-50 cursor-not-allowed`.

**Secondary button:** full width, `rounded-lg border border-[#48473f] bg-transparent py-2.5 text-sm font-semibold text-[#d6d4ca]`, hover `bg-white/5 text-[#f5f4ee]`.

**Add button (dashed):** `w-full rounded-md border border-dashed border-[#48473f] py-2.5 text-sm font-medium text-[#c9c7bd]`, hover border/text → coral/`#f5f4ee`.

**Delete/icon button:** `rounded-md p-1.5 text-[#e06c5b] hover:bg-[#e06c5b]/10`.

**Inputs / textarea / select (base field class):**

```
w-full rounded-md border border-[#3e3e3a] bg-[#302f2c] px-3.5 py-2.5
text-[15px] font-medium tracking-[0.01em] text-[#f0eee6]
placeholder-[#6a685f] placeholder:font-normal outline-none transition-colors
hover:border-[#55544d] focus:border-[#d97757] focus:ring-2 focus:ring-[#d97757]/30
disabled:opacity-40
```

Error state override: `!border-[#e06c5b] focus:!border-[#e06c5b] focus:!ring-[#e06c5b]/30`.

**Toggle/checkbox chip:** pill-shaped label, checked → `border-[#d97757] bg-[#d97757]/10 text-[#f5f4ee]`; unchecked → `border-[#3e3e3a] bg-[#1f1e1d] text-[#c9c7bd]`; native checkbox tinted `accent-[#d97757]`.

**Custom Dropdown (replaces native `<select>`):** trigger is an `h-10` field styled like inputs (`bg-[#302f2c]`); opens a portaled popover `bg-[#262624] border border-[#3e3e3a] rounded-md shadow-lg shadow-black/40`; selected row highlighted `bg-[#d97757]/15 text-[#f5f4ee]` with a coral checkmark icon; chevron rotates 180° when open.

**Modal:** centered, `bg-black/60 backdrop-blur-sm` backdrop, panel `max-w-2xl rounded-lg border border-[#3e3e3a] bg-[#1a1a18] shadow-2xl`, header/footer divided by `border-t`/`border-b border-[#3e3e3a]`, close button is a coral-on-hover X icon.

**Avatar:** circle, `h-9 w-9 rounded-full bg-[#d97757] text-[#1a1a18] text-sm font-semibold`, shows 2-letter initials.

**Loading spinner:** `h-4 w-4 animate-spin rounded-full border-2 border-[#3e3e3a] border-t-[#d97757]` next to a muted label, centered in a `min-h-[60vh]` box.

**Status message (inline success/error line):** colored dot (`h-2 w-2 rounded-full`) + text, success = `#7fae7f`, error = `#e06c5b`.

**Error banner:** `rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-sm text-red-300` — note: this one uses Tailwind's stock red, not the custom palette; normalize to `#e06c5b` tones when building this in this project.

**Header:** `border-b border-[#3e3e3a] px-7 py-3`, brand lockup on left, page-specific actions slot on right.

**Sidebar nav:** `w-64`, rows `rounded-lg px-3 py-2 text-base`; active row `bg-[#262624] font-medium text-[#f5f4ee]`; inactive `text-[#c9c7bd]` → hover same active styling; logout control pinned to bottom via `mt-auto border-t border-[#3e3e3a]`.

**OTP-style input boxes:** `h-14 rounded-lg border border-[#48473f] bg-[#262624] text-center text-xl font-semibold`, focus → coral border + `ring-2 ring-[#d97757]/40`.

---

## 5. Icons

All icons are hand-written inline SVG (no icon library), `viewBox="0 0 24 24"`. Two stroke conventions:

- **Nav/utility icons:** `stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"` (grid, building, users, tag, trash, eye, plus, calendar, chart, bed, receipt, clipboard, etc).
- **Brand sunburst:** 8 radiating lines from center, `strokeWidth="1.6" strokeLinecap="round"`, colored coral (`#d97757`) — this is both the favicon and the in-app brand logo.
- **Solid-fill brand glyphs** (e.g. WhatsApp-style icons): `fill="currentColor"`.
- **Lock / message icons:** `strokeWidth="2"`.

---

## 6. Brand identity

- **Name:** "STAY PILOT", tagline **"Property Management System"**.
- **Logo:** 8-spoke coral sunburst icon + serif wordmark, stacked tagline below in tracked-out uppercase.
- **Favicon:** the same sunburst, coral stroke on transparent background.

---

## 7. Overall design language summary

1. Dark is the default theme — warm charcoal/black backgrounds (`#1a1a18`/`#262624`), not pure black or blue-black. A light mode exists too (toggled via the sidebar's sun/moon button, `frontend/src/lib/ThemeContext.jsx`), using the same warm/flat/coral-accent vibe inverted (off-white backgrounds, dark warm text) — see `:root[data-theme="light"]` in `src/index.css`. Every component must use the semantic tokens (`bg-background`, `text-foreground`, `hover:bg-foreground/5`, etc.), never a literal `white`/`black`/hex value for anything that should adapt between the two.
2. One accent color (coral `#d97757`) used sparingly — primary actions, focus states, the brand mark, selected states. Everything else is grayscale/charcoal.
3. Status/semantic colors are desaturated and used only as translucent pill backgrounds (`/12`–`/15` opacity) with full-opacity text in the same hue — never solid-fill badges.
4. Flat design: borders do the separating work, not shadows or elevation. One hairline border color (`#3e3e3a`) used almost everywhere.
5. `rounded-lg` (8px-ish) is the default corner radius for anything box-shaped; `rounded-full` only for avatars/pills.
6. Sans-serif (Geist, or an equivalent system/Inter stack) for all UI; serif (Georgia) reserved exclusively for the brand wordmark and hero greetings — a deliberate "display font" accent, used nowhere else.
7. Custom-styled form controls everywhere (dropdown, inputs, toggles) — never native browser chrome — so every control shares the same dark-surface/coral-focus look.

---

## Project-specific notes

- Brand wordmark is **"STAY PILOT"**; tagline is **"Property Management System"** (not the gym tagline this spec was originally authored against).
- Sidebar modules are the Hotel Operations module list from `PRD.md` §4 — see `frontend/src/components/Sidebar.jsx`.
- Where the token file (§1 CSS custom properties) and the literal-hex table disagree (e.g. `--background` vs `#1a1a18`), this project follows the **literal/rendered hex table**, since that reflects what actually ships on screen.
- Shared primitives living under `frontend/src/components/`: `Brand`, `Header`, `HeaderUser`, `Avatar`, `Sidebar`, `PrimaryButton`, `SecondaryButton`, `Card`, `StatusBadge`. Build new UI by composing these before writing new one-off styles.
