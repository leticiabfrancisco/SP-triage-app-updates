import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/svelte';
import { axe } from 'vitest-axe';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import BackButton from '$lib/components/BackButton.svelte';

describe('BackButton component', () => {
	beforeEach(() => {
		cleanup();
	});

	it('renders with an accessible label', () => {
		const { getByRole } = render(BackButton, { props: { label: 'Back' } });
		const button = getByRole('button', { name: 'Back' });
		expect(button).toBeInTheDocument();
	});

	it('has a 44x44 minimum touch target', () => {
		// jsdom does not apply component-scoped CSS from injected <style> tags,
		// so we assert against the compiled component source directly.
		const source = readFileSync(
			resolve(__dirname, '../../src/lib/components/BackButton.svelte'),
			'utf-8'
		);
		expect(source).toMatch(/\.back-button[^}]*min-width:\s*44px/);
		expect(source).toMatch(/\.back-button[^}]*min-height:\s*44px/);
	});

	it('invokes history.back() on activation', async () => {
		const backSpy = vi.spyOn(window.history, 'back').mockImplementation(() => {});
		const { getByRole } = render(BackButton, { props: { label: 'Back' } });
		await fireEvent.click(getByRole('button', { name: 'Back' }));
		expect(backSpy).toHaveBeenCalledTimes(1);
		backSpy.mockRestore();
	});

	it('passes axe accessibility check', async () => {
		const { container } = render(BackButton, { props: { label: 'Back' } });
		const results = await axe(container);
		expect(results).toHaveNoViolations();
	});
});
