# Research: Kiosk Display Core

**Feature**: `006-kiosk-display-core`
**Phase**: 0 — Research & Unknowns Resolution
**Date**: 2026-05-25

---

## Decision 1: Shopper URL Format for Kiosk QR Code

**Decision**: The kiosk token endpoint returns a URL in the format `${SHOPPER_BASE_URL}/en/kiosk-verification?t=<signed-jwt>`.

**Rationale**:
- `SHOPPER_BASE_URL` is already used in `packages/api/src/routes/qr/generate.ts` — reusing it avoids a new env var.
- `/en/kiosk-verification` follows the existing `[lang]/[process]` SvelteKit route convention. Using `en` as the fixed language is correct because the kiosk-verification shopper-side page (built in Iteration 5) will surface a language selector at that point.
- `?t=` matches the query parameter already read by `+layout.server.ts` (`url.searchParams.get('t')`), so the existing layout JWT-verification logic handles kiosk tokens without modification when a shopper scans the code.
- The `kiosk-verification` process slug is already defined in `VALID_PROCESSES` in `packages/frontend/src/lib/i18n/languages.ts` and in `packages/api/src/types/payload.ts`.

**Alternatives considered**:
- `?token=` as query param — rejected; inconsistent with the existing `?t=` convention throughout the codebase.
- A separate base URL for kiosk — rejected; adds an unnecessary env var and deployment complexity.

---

## Decision 2: `ref` Field in KioskPayload

**Decision**: Populate `ref` with the value of `kiosk_id` when constructing a kiosk token.

**Rationale**:
- `BasePayload` (which `KioskPayload` extends) requires `ref: string`. This field identifies the primary reference entity for the token — for kiosk tokens the physical kiosk is the reference.
- `kiosk_id` is already a required parameter and is the most natural reference identifier for a kiosk device.
- No schema change is needed to `payload.ts`.

**Alternatives considered**:
- Making `ref` optional in `BasePayload` — rejected; would require modifying a shared type and potentially break the form-scan flow.
- Using a combined `${airport}/${kiosk_id}` string — rejected; redundant given kiosk_id, airport, and location are already separate fields in `KioskPayload`.

---

## Decision 3: UUID Generation for `qr_instance_id`

**Decision**: Use `crypto.randomUUID()` (Node.js built-in, available since v14.17).

**Rationale**:
- No additional npm package required.
- `crypto.randomUUID()` is available in the API runtime (Node.js 20+) and produces a cryptographically random UUID v4.
- Consistent with the project's simplicity principle — YAGNI; adding a `uuid` package would be redundant.

**Alternatives considered**:
- `uuid` npm package — rejected; `crypto.randomUUID()` is identical for this use case.

---

## Decision 4: `qrcode` Package for Client-Side QR Generation

**Decision**: Add `qrcode@^1.5.4` as a production dependency and `@types/qrcode` as a dev dependency in `packages/frontend`.

**Rationale**:
- `qrcode` is the most widely used, well-maintained QR code generation library for JavaScript. It supports `toDataURL()` which returns a base64 PNG — trivially usable as an `<img src>`.
- Client-side generation keeps the API stateless and avoids image data transfer over the network.
- `toDataURL(url, { errorCorrectionLevel: 'M', margin: 2, color: { dark: '#000000', light: '#FFFFFF' } })` satisfies all QR spec requirements.
- The `width` option (set to match the rendered CSS size in pixels) controls QR resolution.

**Alternatives considered**:
- Server-side QR generation and returning the image from the API — rejected; adds latency and requires image transfer; breaks the stateless token endpoint contract.
- `qrcode.react` — rejected; React-specific, incompatible with Svelte.
- `node-qrcode` — same package as `qrcode`; npm name is `qrcode`.

---

## Decision 5: `isKiosk` Detection in Root Layout

**Decision**: In `+layout.server.ts`, check `url.pathname.startsWith('/kiosk')` and include `isKiosk: boolean` in the returned data object. The root `+layout.svelte` uses `data.isKiosk` to conditionally render `<CookieConsent />` and `<GdprFooter />`.

**Rationale**:
- SvelteKit layout `load` functions receive the `event` object including `url`. Pathname inspection is the simplest mechanism with no coupling to child routes.
- Page data from `+page.server.ts` is NOT automatically available in parent layouts — the layout's own load function must produce the flag.
- No Svelte store, no prop drilling, no event dispatch needed.
- If future kiosk sub-routes are added (e.g., `/kiosk/setup`), the `startsWith` check covers them automatically.

**Alternatives considered**:
- A separate `kiosk/+layout.svelte` that overrides the root layout — rejected; SvelteKit does not support layout override (a child layout is additive); this would require moving `<slot />` wrapping logic into the nested layout, breaking the flex footer pattern for the kiosk route.
- Svelte context / store for `isKiosk` — rejected; stores are for reactive state that changes over time; this is a static load-time flag.

---

## Decision 6: Rate Limiting on Kiosk Token Endpoint

**Decision**: Apply a rate limit of 60 requests per minute per IP (`@fastify/rate-limit` plugin already installed).

**Rationale**:
- The endpoint has no authentication. A rate limit prevents trivial token-minting abuse.
- 60 req/min is generous for legitimate kiosk use (one request per 20 s = 3 req/min per device) while blocking simple probing.
- Consistent with the existing `generateRoute` which uses 100 req/min.

**Alternatives considered**:
- No rate limit — rejected; no-auth endpoint without rate limiting is an easy target.
- API key authentication — rejected per spec Q2 (tokens are short-lived and carry no sensitive data).

---

## Decision 7: Component Decomposition for 150-Line Compliance

**Decision**: Split the kiosk UI into three components.

| Component | Responsibility | Est. Lines |
|---|---|---|
| `KioskDisplay.svelte` | Orchestration: token polling, countdown timer, rotation trigger | ~120 |
| `KioskQrCode.svelte` | Renders a single QR `<img>` with CSS fade; accepts `src` prop | ~55 |
| `KioskSubtitle.svelte` | Rotates through `kioskLanguages` entries every 3 s with CSS fade | ~65 |

If `KioskDisplay.svelte` grows beyond ~120 lines, the polling + timer logic is extracted to `packages/frontend/src/lib/kiosk/kioskRotation.ts`.

**Alternatives considered**:
- Single monolithic kiosk page component — rejected; would exceed 150 lines and violate constitution IV.

---

## Decision 8: Subtitle Translations

**Decision**: The `kioskLanguages.ts` module maps each of the 10 LANGUAGES entries to the phrase "Scan to start your tax refund" in the appropriate language. Professional translations are added as placeholder strings (English for all) in Iteration 4, with real translations to be supplied before production deployment.

**Language order**: Matches the existing `LANGUAGES` array in `packages/frontend/src/lib/i18n/languages.ts`:
`en → zh-Hans → zh-Hant → ko → ar → pt → es → hi → fr → ja`

| Code | Label | Dir | Phrase (placeholder) |
|---|---|---|---|
| en | English | ltr | Scan to start your tax refund |
| zh-Hans | 简体中文 | ltr | 扫描以开始您的退税 *(placeholder — needs professional translation)* |
| zh-Hant | 繁體中文 | ltr | 掃描以開始您的退稅 *(placeholder)* |
| ko | 한국어 | ltr | 세금 환급을 시작하려면 스캔하세요 *(placeholder)* |
| ar | العربية | rtl | امسح لبدء استرداد الضريبة *(placeholder)* |
| pt | Português | ltr | Digitalize para iniciar seu reembolso fiscal *(placeholder)* |
| es | Español | ltr | Escanee para iniciar su devolución de impuestos *(placeholder)* |
| hi | हिन्दी | ltr | अपना कर वापसी शुरू करने के लिए स्कैन करें *(placeholder)* |
| fr | Français | ltr | Scannez pour commencer votre remboursement de taxe *(placeholder)* |
| ja | 日本語 | ltr | 税金還付を開始するにはスキャンしてください *(placeholder)* |

**Alternatives considered**:
- Reusing the existing `messages.ts` i18n system — rejected; `messages.ts` covers shopper-flow UI strings; mixing kiosk-specific display strings into it adds noise to the existing translation catalogue.
- Deferring translations entirely — rejected; having at least placeholder strings allows the subtitle rotation to be fully tested against real language entries.
