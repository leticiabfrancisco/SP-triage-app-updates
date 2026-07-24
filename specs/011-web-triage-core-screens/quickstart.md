# Quickstart Validation Guide: Web Triage App — Phase 2 Core Flow Screens

**Feature**: 011-web-triage-core-screens | **Date**: 2026-07-17

## Prerequisites

- Node.js 20+, pnpm 9+
- `pnpm install` from repo root
- Phase 1 (`010-web-triage-app`) already implemented and passing (`/form-scan/[country_code]` welcome screen)

## Setup

```bash
# From repository root
cd packages/triage-web
pnpm dev
# App runs at http://localhost:5173
```

## Validation Scenarios

### 1. Country of Purchase — Pre-fill and Override

**Steps**:
1. Navigate to `http://localhost:5173/form-scan/es`, tap "Get started" / Start.
2. Verify the Country of Purchase screen shows "Spain" pre-selected and "Continue" already enabled.
3. Change the dropdown to "France", tap "Continue".

**Expected**: Trip Details screen loads next; departure country later defaults to "France" (see Scenario 2), confirming the manually chosen purchase country (not the QR-derived one) was carried forward (US1 AC3).

### 2. Trip Details — Smart Default, Cascading Locations, Date Bounds

**Steps**:
1. From Scenario 1's endpoint, verify departure country defaults to "France".
2. Change departure country to a country with configured placeholder locations (see `lib/trip/locations.ts`) — verify the location dropdown updates and any prior selection clears.
3. Change departure country to one with NO configured locations — verify the location control shows a disabled "No locations available" state.
4. Open the date picker — verify dates before today are disabled and dates beyond +12 months are unselectable.
5. Verify "Continue" stays disabled until country, location, and date are all set.

**Expected**: SC-011 (no stale locations selectable), FR-033/FR-034 satisfied.

### 3. Instructions — All Three Routing Combinations

**Steps** (repeat Scenarios 1-2 with different country combinations):
1. Departure ≠ purchase country → Instructions shows "send form to Planet" path.
2. Departure = purchase country, and that country IS in the digital-customs placeholder list (e.g., Spain) → Instructions shows "digital customs" path.
3. Departure = purchase country, and that country is NOT in the digital-customs list → Instructions shows "send form to Planet" path.

**Expected**: Generic "customs approval" block renders first in all three cases, followed by the correct path-specific block (heading, body, image, Lottie area) — matches SC-010.

### 4. Lottie Reduced-Motion and Failure Fallback

**Steps**:
1. In OS/browser settings, enable "reduce motion", reload the Instructions screen.
2. Verify the static fallback image renders in place of the animation with no layout shift.
3. With reduced-motion off, simulate a network failure for the Lottie JSON asset (e.g., DevTools request blocking) and reload.
4. Verify the same static fallback image renders instead of a broken/blank animation area.

**Expected**: FR-038 satisfied; reserved layout space prevents content jump in both cases.

### 5. Back Navigation Preserves State

**Steps**:
1. Set Country of Purchase to "France", advance to Trip Details, fill in all three fields, advance to Instructions.
2. Tap the in-screen back control — verify Trip Details reappears with all three fields still filled in.
3. Tap back again (or use browser back) — verify Country of Purchase still shows "France" selected.
4. Reload the browser mid-flow (e.g., on Trip Details) — verify previously entered values are restored, not blank.

**Expected**: FR-039, FR-039a, SC-012 satisfied.

### 6. Direct URL Access Redirects to Earliest Incomplete Step

**Steps**:
1. Open a fresh browser tab (no prior session state) and navigate directly to `http://localhost:5173/form-scan/es/instructions`.
2. Verify the app redirects to the Country of Purchase screen (the earliest incomplete step), not a broken/blank Instructions page.

**Expected**: FR-040 satisfied.

### 7. Accessibility and RTL

**Steps**:
1. Run the automated axe-core checks (`pnpm test`, includes `vitest-axe` assertions) across all three new screen components — verify zero violations (SC-013).
2. Switch language to Arabic, revisit all three screens — verify dropdowns, date picker, back button, and Instructions text/image/Lottie block mirror correctly in RTL with no layout breakage at 360px width (SC-014).

**Expected**: Matches the Phase 1 accessibility/RTL standard, per FR-041.
