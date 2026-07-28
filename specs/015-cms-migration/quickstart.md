# Quickstart: CMS Migration Validation Guide

**Feature**: 015-cms-migration | **Date**: 2026-07-23

## Prerequisites

- Node.js 22.x
- pnpm installed
- Repository cloned: `git clone ... && cd shopper-integrator`
- On branch: `git checkout 015-cms-migration`

## Setup

```bash
pnpm install
```

## Validation Scenarios

### 1. Content Migration Verification (FR-010, FR-011)

**Proves**: No content lost or altered during format migration.

```bash
# Run the migration comparison script
pnpm --filter triage-web run verify:content-migration
```

**Expected output**:
```
Comparing 87 customs-approval-steps entries...  ✓ All match
Comparing 12 departure-locations entries...     ✓ All match (no migration needed)
Comparing 2 routing-outcome-content entries...  ✓ All match
Total: 101 entries × 7 locales = 0 differences
```

The script:
1. Reads each content file in the NEW format
2. Transforms it to the application's internal representation
3. Compares against a snapshot generated from the OLD format
4. Reports any differences at the field level

### 2. Type Safety / Schema Validation (FR-008)

**Proves**: Structural errors are caught at build time.

```bash
# Build the app — triggers schema validation
pnpm --filter triage-web run build
```

**Expected**: Build succeeds with zero schema errors.

```bash
# Introduce a deliberate error to verify detection
# (e.g., remove a required locale from a content file)
pnpm --filter triage-web run validate:content
```

**Expected**: Validation fails with a clear error:
```
ERROR: content/customs-approval-steps/alicante-customs.yaml
  Missing required locale "de" in path: en.steps[0].heading
```

### 3. CMS Admin Access (FR-001, FR-004b)

**Proves**: Editors can access the CMS without separate infrastructure.

```bash
# Start the dev server
pnpm --filter triage-web run dev
```

Navigate to: `http://localhost:5173/admin`

**Expected**:
- CMS admin loads (Sveltia CMS UI)
- "Sign in with GitHub" button appears
- After authenticating with a PAT: collections are listed (Customs Approval Steps, Departure Locations, Routing Outcome Content)

### 4. Edit and Save Workflow (FR-001, FR-003)

**Proves**: Content edits produce Git commits.

1. Open the CMS admin at `/admin`
2. Navigate to Customs Approval Steps → "alicante-customs"
3. Switch to the French locale
4. Edit the heading text
5. Click Save

**Expected**:
- A new commit appears on the `main` branch
- The commit message references the entry
- Running `pnpm --filter triage-web run build` succeeds
- The application renders the updated French heading

### 5. Add/Reorder/Remove Steps (FR-006)

**Proves**: Step management works correctly.

1. Open a customs entry with 1 step
2. Click "Add" to add a second step
3. Fill in required fields for all locales
4. Drag step 2 above step 1
5. Save

**Expected**:
- Content file shows 2 steps in the reordered position
- App renders both steps in the new order

### 6. Preview Without Local Dev (FR-009, SC-005)

**Proves**: Editors can verify changes remotely.

1. Make a content edit via the CMS admin (deployed on Vercel)
2. Wait for Vercel to redeploy (typically 1–2 minutes)
3. Visit the production URL for the affected page

**Expected**: Updated content is visible within 5 minutes of saving.

### 7. Keystatic Removal (SC-006)

**Proves**: Old CMS can be fully removed.

```bash
# After migration is verified, remove Keystatic
pnpm --filter triage-web remove @keystatic/core
rm packages/triage-web/keystatic.config.ts
rm packages/triage-web/src/lib/content/keystaticReader.ts

# Verify everything still works
pnpm --filter triage-web run build
pnpm --filter triage-web run test
pnpm --filter triage-web run test:e2e
```

**Expected**: All builds and tests pass. Application renders all content identically.

## Test Commands Summary

| Command | Purpose |
|---------|---------|
| `pnpm --filter triage-web run validate:content` | Validate all content files against Zod schemas |
| `pnpm --filter triage-web run verify:content-migration` | Compare old vs new format output |
| `pnpm --filter triage-web run test` | Unit tests (includes content reader tests) |
| `pnpm --filter triage-web run test:e2e` | End-to-end tests (includes content rendering) |
| `pnpm --filter triage-web run build` | Full production build (triggers schema validation) |
