import sanitize from 'sanitize-html';

/**
 * Sanitizes CMS-authored rich text to a fixed allow-list before it is ever
 * rendered via `{@html ...}` (contracts/sanitization-allowlist.md, FR-003/
 * FR-004). Only `<strong>`, `<b>`, `<em>`, `<i>`, `<br>` survive, with zero
 * attributes retained on any tag. `<script>`/`<style>`/`<iframe>` are
 * stripped along with their contents; any other unknown/disallowed tag is
 * stripped but its surrounding plain text is preserved. Idempotent — safe to
 * run more than once on the same input.
 */
export function sanitizeHtml(input: string): string {
	return sanitize(input, {
		allowedTags: ['strong', 'b', 'em', 'i', 'br'],
		allowedAttributes: {},
		disallowedTagsMode: 'discard',
		nonTextTags: ['script', 'style', 'iframe']
	});
}
