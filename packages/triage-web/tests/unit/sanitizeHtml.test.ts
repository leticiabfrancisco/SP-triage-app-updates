import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from '$lib/content/sanitizeHtml';

describe('sanitizeHtml', () => {
	it('preserves allow-listed tags with zero attributes', () => {
		expect(sanitizeHtml('<strong>Departures area</strong>')).toBe('<strong>Departures area</strong>');
		expect(sanitizeHtml('<b>bold</b>')).toBe('<b>bold</b>');
		expect(sanitizeHtml('<em>italic</em>')).toBe('<em>italic</em>');
		expect(sanitizeHtml('<i>italic</i>')).toBe('<i>italic</i>');
		expect(sanitizeHtml('line one<br>line two')).toBe('line one<br />line two');
	});

	it('strips attributes from otherwise-allowed tags', () => {
		expect(sanitizeHtml('<strong class="x" onclick="alert(1)">text</strong>')).toBe('<strong>text</strong>');
	});

	it('removes <script> tags and their contents entirely', () => {
		expect(sanitizeHtml('<script>alert(1)</script>text')).toBe('text');
	});

	it('removes <style> and <iframe> tags and their contents entirely', () => {
		expect(sanitizeHtml('<style>body{color:red}</style>text')).toBe('text');
		expect(sanitizeHtml('<iframe src="evil"></iframe>text')).toBe('text');
	});

	it('strips unknown/disallowed tags while preserving surrounding plain text', () => {
		expect(sanitizeHtml('<div>hello</div> world')).toBe('hello world');
		expect(sanitizeHtml('<a href="x">link</a> text')).toBe('link text');
	});

	it('strips event-handler attributes even on allowed tags used with mixed markup', () => {
		expect(sanitizeHtml('<strong onmouseover="evil()">safe</strong> <script>bad()</script>')).toBe(
			'<strong>safe</strong> '
		);
	});

	it('is idempotent — sanitizing already-sanitized output produces the same result', () => {
		const once = sanitizeHtml('<strong>Departures area</strong>, <em>gate 3</em><br>');
		const twice = sanitizeHtml(once);
		expect(twice).toBe(once);
	});
});
