# Data Model: Language Selection Shell

## Entities

### Language

Represents a supported display language on the selection page. The list is static for this iteration.

| Field | Type | Constraints |
|-------|------|-------------|
| `code` | `string` | ISO 639-1 code with script subtag where needed. One of: `en`, `zh-Hans`, `zh-Hant`, `ko`, `ar`, `pt`, `es`, `hi`, `fr`, `ja` |
| `label` | `string` | Native-script display name. Non-empty. Rendered verbatim without translation. |
| `dir` | `'ltr' \| 'rtl'` | Text direction for `lang` and `dir` HTML attributes. `rtl` for `ar` only; `ltr` for all others. |
| `initial` | `boolean` | `true` → visible in the initial 8-button grid. `false` → hidden until "Show more" is tapped. |

**Complete language list**

| code | label | dir | initial |
|------|-------|-----|---------|
| `en` | English | ltr | true |
| `zh-Hans` | 简体中文 | ltr | true |
| `zh-Hant` | 繁體中文 | ltr | true |
| `ko` | 한국어 | ltr | true |
| `ar` | العربية | rtl | true |
| `pt` | Português | ltr | true |
| `es` | Español | ltr | true |
| `hi` | हिन्दी | ltr | true |
| `fr` | Français | ltr | false |
| `ja` | 日本語 | ltr | false |

**Invariants**:
- Exactly 8 languages have `initial: true`
- Exactly 1 language has `dir: 'rtl'` (Arabic, `ar`)
- All `code` values are unique
- No language has an empty `label`

**State**: No lifecycle state — the Language list is a static constant; no create/update/delete operations.

---

### JWT Token (Verified Payload)

The decoded and signature-verified payload extracted from the `t` URL query parameter. Produced by the `packages/api` service; consumed read-only by the frontend.

| Claim | Type | Description | Constraints |
|-------|------|-------------|-------------|
| `process` | `'form-scan' \| 'kiosk-verification'` | Identifies the tax-free process type | Must be one of the two recognised values |
| `ref` | `string` | Transaction or session reference (opaque) | Non-empty; not displayed to the shopper |
| `exp` | `number` | Unix timestamp — token expiry | Must be strictly in the future at validation time |
| `iat` | `number?` | Unix timestamp — issued at | Optional; informational only |

**No PII**: The JWT payload contains no shopper personal data (confirmed in clarification session). All claims are operational identifiers.

**Validation sequence** (executed by `+layout.server.ts` before any page loads):
1. Token must be present and non-empty → else redirect to `/error`
2. Token must be syntactically valid JWT (3 dot-separated base64url segments) → else redirect to `/error`
3. Signature must verify against `JWT_SECRET` (HS256) → else redirect to `/error`
4. `exp` must be in the future → else redirect to `/error`
5. JWT runtime errors (secret missing, unexpected crash) → redirect to `/error`

**Additional validation** (executed by root `+page.server.ts`):
6. `process` must be one of `form-scan`, `kiosk-verification` → else redirect to `/error`

**Token handling rule**: The raw `t` parameter string is never mutated. It is passed through the URL exactly as received — from entry point → language selection → process route.

---

### Process Route

The destination URL constructed and navigated to when the shopper taps a language button.

| Component | Source | Constraints |
|-----------|--------|-------------|
| `lang` | Shopper's language button tap | Must match a `code` in the Language list |
| `process` | Decoded JWT `process` claim | Must be `form-scan` or `kiosk-verification` |
| `t` | Original `t` query parameter | Preserved exactly — no re-encoding or modification |

**URL pattern**: `/{lang}/{process}?t={jwt}`

**Examples**:

```
/en/form-scan?t=eyJhbGciOiJIUzI1NiJ9...
/ar/kiosk-verification?t=eyJhbGciOiJIUzI1NiJ9...
/zh-Hans/form-scan?t=eyJhbGciOiJIUzI1NiJ9...
```

**Process guard validation** (`[lang]/[process]/+page.server.ts` — runs before any process page):
1. `lang` must exist in the Language list → else redirect to `/error`
2. `process` URL segment must match the `process` claim in the decoded payload → else redirect to `/error`
3. `process` must be one of the recognised values → else redirect to `/error`
4. Token validity re-confirmed by layout guard (as with all routes)

---

## Entity Relationships

```
JWT Token
  └─ process claim ──► Process Route
                            └─ lang segment ──► Language (code)
                            └─ process segment ──► must match JWT process claim
```

The language selection page is stateless from a data perspective: no reads from a database, no writes. All data flows through the URL (`t` parameter in, `/{lang}/{process}?t={jwt}` URL out).
