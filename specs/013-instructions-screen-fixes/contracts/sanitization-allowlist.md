# Contract: CMS Rich-Text Sanitization Allow-List

Governs `lib/content/sanitizeHtml.ts`, applied server-side to every CMS-authored text field before it reaches a `{@html}` render site (`CustomsApprovalStep.heading`/`description`, `RoutingOutcomeContent.heading`/`body`). Implements FR-003/FR-004.

## Allowed tags

| Tag | Purpose | Attributes allowed |
|---|---|---|
| `<strong>` | Bold/emphasis | none |
| `<b>` | Bold/emphasis (legacy authoring) | none |
| `<em>` | Italic/emphasis | none |
| `<i>` | Italic/emphasis (legacy authoring) | none |
| `<br>` | Line break | none |

No other tags are permitted. No tag may carry any attribute (including `style`, `class`, `id`, or any `on*` event-handler attribute) — this is a hard allow-list with zero attribute passthrough, eliminating attribute-based XSS vectors entirely (OWASP A03: Injection).

## Required behavior

1. **Unknown/disallowed tags** (e.g. `<script>`, `<img>`, `<a>`, `<div>`, or malformed/unclosed tags) MUST be stripped entirely — the tag characters are removed, but any surrounding plain text content MUST be preserved and MUST still render correctly (Edge Case: mixed supported/unsupported markup in the same field).
2. **`<script>` tags and their contents MUST be removed completely** (never stripped-tag-but-kept-content), same for any tag capable of executing script (`<script>`, `<style>`, `<iframe>`, event-handler attributes on any tag).
3. Output is a plain string safe to pass directly to Svelte's `{@html ...}` with no further processing required by the caller.
4. Sanitization is idempotent — running it twice on already-sanitized output MUST produce the same result (safe against accidental double-sanitization if a caller is refactored later).

## Non-goals (explicitly out of scope per spec Assumptions)

- Lists (`<ul>`/`<ol>`/`<li>`), links (`<a>`), headings, or any block-level formatting — not currently authored, not required by any FR.
- Markdown parsing — CMS fields are plain-text/HTML, not Markdown.
