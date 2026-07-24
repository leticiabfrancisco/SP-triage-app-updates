# Quickstart: Instructions Screen Fixes & Polish

Validation guide for the six user stories. See `data-model.md` and `contracts/` for exact shapes/rules; this doc only covers how to run/verify each fix.

## Prerequisites

- `pnpm install` at repo root (adds `@dotlottie/dotlottie-web`, `sanitize-html` to `packages/triage-web` dependencies; `@playwright/test`, `@types/node` to devDependencies)
- `packages/triage-web/.env` present (gitignored — copy `.env.example`; required for `$env/static/public` to resolve at dev-server boot, per repo memory)
- `pnpm exec playwright install --with-deps chromium` (one-time, downloads the Playwright browser binary)
- **Do not** use `pnpm run <script>` in this package (blocked by `[ERR_PNPM_IGNORED_BUILDS]`, per repo memory) — call binaries directly via `./node_modules/.bin/<tool>`, e.g. `./node_modules/.bin/vitest run`

## User Story 1 — Layout matches design (P1)

1. **Figma MCP gate first**: confirm target frame(s) for node `18587:13609` before touching CSS (constitution UI Rules).
2. `cd packages/triage-web && ./node_modules/.bin/vite dev` → open `/form-scan/de` → walk to Instructions.
3. At a mobile viewport (375px) and a desktop viewport (1440px), compare live rendering to the confirmed Figma frame: spacing/typography/layout match; layout is not a stretched mobile view on desktop.
4. Click "Start Again" → confirm `sessionStorage['triage-web-flow']` is cleared and the browser navigates to `/form-scan`.

## User Story 2 — Rich text renders (P1)

1. In Keystatic (or a local seeded `content/routing-outcome-content/*.md` entry, per repo memory's local-content gap), set a `body` field to include `<strong>Departures area</strong>`.
2. Reload the Instructions screen → confirm "Departures area" renders bold, with **zero** visible `<`/`>` characters.
3. Set a field to include an unsupported tag, e.g. `<script>alert(1)</script>text` → confirm no alert fires, the tag is stripped, and `text` still renders.
4. `./node_modules/.bin/vitest run tests/unit/sanitizeHtml.test.ts` — passes, covering the allow-list in `contracts/sanitization-allowlist.md`.

## User Story 3 — Image overlay sizing (P2)

1. **Figma MCP gate first**: confirm target frame for node `18587:13776`.
2. View a customs-approval step with an image at 375px width → image fills available width.
3. View the same step at 1440px width → image does not exceed its Figma-sourced max size and stays centered.

## User Story 4 — Animation failure placeholder (P2)

1. Temporarily point a step's `animationPath` at a non-existent file (or use `tests/component/LottieBlock.test.ts`'s existing failure-simulation approach).
2. Confirm a grey placeholder box (matching the animation's intended `width`/`height`) renders — no blank gap, no layout shift, no console-visible broken element.
3. Repeat with `fallbackSrc` also pointed at a non-existent image → confirm the placeholder still renders (FR-007's "no fallback configured" case).

## User Story 5 — `.lottie` playback (P2)

1. Set a step's `animationPath` to a `.lottie` file under `static/lottie/`.
2. Confirm it plays automatically and loops, visually indistinguishable from an existing `.json` animation.
3. Confirm a step still using the existing `.json` format continues to play unchanged (no regression, FR-007b).
4. `./node_modules/.bin/vitest run tests/component/DotLottieBlock.test.ts tests/component/LottieBlock.test.ts` — both pass.

## User Story 6 — Automated regression coverage (P3)

1. `./node_modules/.bin/playwright test` → all specs in `contracts/playwright-coverage.md`'s matrix pass at both `mobile` and `desktop` projects.
2. Deliberately reintroduce one fixed regression (e.g. revert the sanitization call) → rerun → confirm the corresponding spec (`instructions.spec.ts`) fails, clearly identifying the affected screen (SC-005/Acceptance Scenario 2).
3. `./node_modules/.bin/vite build` (clean, after `./node_modules/.bin/svelte-kit sync`) → confirm zero of the four warnings listed in research.md Decision 1 (SC-004).

## Full regression sweep

- `./node_modules/.bin/vitest run` — all unit + component tests pass (including new `sanitizeHtml.test.ts`, `PlaceholderBox.test.ts`, `DotLottieBlock.test.ts`, extended `LanguageSheet.test.ts`/`InstructionsScreen.test.ts` assertions).
- `./node_modules/.bin/playwright test` — full E2E suite (functional + visual) passes at both viewports.
- `./node_modules/.bin/vite build` — zero warnings.
