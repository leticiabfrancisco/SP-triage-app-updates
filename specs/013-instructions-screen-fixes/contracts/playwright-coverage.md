# Contract: Playwright Regression Coverage Matrix

Governs the new `packages/triage-web/tests/e2e/` suite (`@playwright/test`). Implements FR-011/SC-005, per the 2026-07-18 clarification: every spec below combines **functional assertions** (interactions/rendered content) with **screenshot-based visual comparisons** (`expect(page).toHaveScreenshot()`) at both viewports.

## Viewports (both projects run every spec below)

| Project name | Viewport | Rationale |
|---|---|---|
| `mobile` | 375×812 | Matches the app's existing `--max-content-width: 360px` mobile-first container (research.md Decision 7) |
| `desktop` | 1440×900 | Common desktop baseline; exact desktop layout values still sourced from Figma MCP per research.md Decision 9 |

## Screen → spec file → coverage

| Screen | Spec file | Functional assertions | Visual regression |
|---|---|---|---|
| Welcome / Language selection | `welcome.spec.ts` | Welcome screen renders; opening `LanguageSheet` lists all supported languages; selecting a language updates `document.documentElement.lang`/`dir` and persists across reload (regression guard for the RTL bug documented in repo memory) | Screenshot of Welcome screen + open `LanguageSheet` |
| Country of Purchase | `country-of-purchase.spec.ts` | Country selection persists to `flowStore`; invalid/non-EU-27 codes rejected per existing validation | Screenshot of Country of Purchase screen |
| Trip Details | `trip-details.spec.ts` | Departure location dropdown populated (static fallback content, since local dev has no seeded Keystatic `content/`); date input accepts a valid date; submitting navigates to Instructions | Screenshot of Trip Details screen |
| Instructions | `instructions.spec.ts` | Sanitized bold text renders as real `<strong>` (not literal tags) — regression guard for FR-003/FR-004; carousel Next/Previous cycles steps; "Start Again" clears `flowStore`/`sessionStorage` and navigates to `/form-scan`; simulated animation-load failure renders `PlaceholderBox` at the correct dimensions (no layout shift) — regression guard for FR-007/FR-007c; a step/reference image's bounding box does not exceed its overlay container at either viewport — regression guard for FR-005/FR-006 | Screenshot of Instructions screen (default step) + Screenshot with a forced animation failure (placeholder visible) |

## Execution

- `webServer`: `vite preview` (production build) — see research.md Decision 7 for rationale (avoids dev-server/HMR flakiness, exercises real SSR output).
- Local dev has no seeded Keystatic content (per repo memory: an empty-but-successful CMS fetch is a known, undecided edge case) — all specs assert against the **static fallback** content paths (`STATIC_CUSTOMS_APPROVAL_FALLBACK`, `STATIC_ROUTING_OUTCOME_FALLBACK`), which are always available regardless of CMS connectivity.
- Baseline screenshots are committed under each spec's `-snapshots/` directory (Playwright's default convention); regenerating them (e.g. after an intentional design change) requires `playwright test --update-snapshots`, run manually and reviewed like any other code change.
