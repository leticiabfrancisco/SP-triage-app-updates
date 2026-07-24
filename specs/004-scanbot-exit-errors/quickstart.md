# Quickstart: Scanbot Exit Errors

**Feature**: `004-scanbot-exit-errors`  
**Branch**: `004-scanbot-exit-errors`

This is a **frontend-only** iteration. No database migrations, no API changes, no new
infrastructure. All changes are in `packages/frontend`.

---

## Prerequisites

- **Node.js**: 20 LTS
- **pnpm**: 9+
- Existing dev environment from `003-form-scan` is sufficient
- **Git branch**: `004-scanbot-exit-errors`

---

## Setup

### 1. Install dependencies

```sh
pnpm install
```

### 2. Add new environment variables

In `packages/frontend/.env.local`, add:

```env
# Privacy Policy and T&Cs link URLs (opened in new tab from footer on all states)
PUBLIC_PRIVACY_URL=https://example.com/privacy
PUBLIC_TERMS_URL=https://example.com/terms
```

> These default to `'#'` if not set — the footer links always render, but will scroll to top
> if the env vars are missing. Set real URLs for staging/production.

### 3. Start the dev server

```sh
pnpm dev:up
```

Frontend available at `http://localhost:5173`.

---

## Running Tests

All unit tests must be written before production code (constitution Principle II).

```sh
# Run frontend unit tests (watch mode)
pnpm --filter frontend test

# Run frontend unit tests (single run, CI mode)
pnpm --filter frontend test:run

# Run with coverage
pnpm --filter frontend test:coverage
```

---

## TDD Implementation Order

Follow this order strictly (Red → Green → Refactor):

### Step 1: i18n keys (messages.ts)

Write `messages.test.ts` assertions for the 4 new `instructions.*` keys, then add them to
`messages.ts`. Tests should fail first.

### Step 2: ScanInstructions.svelte

Write `ScanInstructions.test.ts`:
- Tips 1, 2, 3 are rendered in chosen language
- "Start scanning" button is present
- Clicking button calls `onStart` prop

Then create `ScanInstructions.svelte`.

### Step 3: FormScanner.svelte — LicenseError

Add test to `FormScanner.test.ts`:
- When `createDocumentScanner` throws `LicenseError`, `onError` is called with
  `{ type: 'license', recoverable: false }`

Then add `LicenseError` case to `mapSdkError`.

### Step 4: +page.svelte

Update `page.test.ts` for new behaviour:
- Page loads in `instructions` state (FormScanner not mounted)
- Clicking "Start scanning" mounts FormScanner
- Cancel returns to instructions state
- Upload retry reuses cached image
- Footer links are present in all states

Then update `+page.svelte`:
1. Change initial `state` from `'scanning'` to `'instructions'`
2. Import and render `ScanInstructions`
3. Add `scanKey` counter + `{#key scanKey}` around `FormScanner`
4. Add `capturedImage` cache + `doUpload()` extracted function
5. Update `handleCancelled` → `state = 'instructions'`
6. Update `handleRetry` → branch on upload vs scan error
7. Add footer links (always rendered, outside state `{#if}`)

---

## Files Changed

| File | Action |
|------|--------|
| `packages/frontend/src/lib/i18n/messages.ts` | MODIFY — add 4 `instructions.*` keys |
| `packages/frontend/src/lib/components/FormScanner.svelte` | MODIFY — add `LicenseError` to `mapSdkError` |
| `packages/frontend/src/lib/components/ScanInstructions.svelte` | CREATE |
| `packages/frontend/src/routes/[lang]/[process]/+page.svelte` | MODIFY — instructions state, scanKey, doUpload, footer |
| `packages/frontend/tests/unit/messages.test.ts` | MODIFY — add instructions key assertions |
| `packages/frontend/tests/unit/ScanInstructions.test.ts` | CREATE |
| `packages/frontend/tests/unit/FormScanner.test.ts` | MODIFY — add LicenseError test |
| `packages/frontend/tests/unit/page.test.ts` | MODIFY — new state machine behaviour |

---

## Verification Checklist

After implementation, verify each success criterion:

- [ ] `SC-001`: Instructions screen shows all 3 tips and "Start scanning" button in correct language on page load
- [ ] `SC-002`: Opening browser DevTools Network tab shows NO `createDocumentScanner` call on page load
- [ ] `SC-003–SC-005`: Error types caught — simulate by mocking SDK in unit tests
- [ ] `SC-006`: Click "Start scanning" → click cancel → instructions screen reappears
- [ ] `SC-007`: From error state, Privacy Policy and T&Cs footer links are clickable
- [ ] `SC-008`: Permission error shows retry; engine-error does not
- [ ] `SC-011`: After cancel, refreshing page immediately does not show "camera in use"
- [ ] `SC-012–SC-015`: Timing criteria verified manually in browser
