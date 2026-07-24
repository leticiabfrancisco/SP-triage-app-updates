import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { axe } from 'vitest-axe';
import LanguageSheet from '$lib/components/LanguageSheet.svelte';

describe('LanguageSheet component', () => {
	const defaultProps = {
		open: true,
		currentLang: 'en',
		onSelect: () => {},
		onClose: () => {}
	};

	it('renders all 7 languages with native names', () => {
		const { getByText } = render(LanguageSheet, { props: defaultProps });

		expect(getByText('English')).toBeInTheDocument();
		expect(getByText('Français')).toBeInTheDocument();
		expect(getByText('Deutsch')).toBeInTheDocument();
		expect(getByText('Español')).toBeInTheDocument();
		expect(getByText('Italiano')).toBeInTheDocument();
		expect(getByText('Português')).toBeInTheDocument();
		expect(getByText('العربية')).toBeInTheDocument();
	});

	it('shows current selection indicator for selected language', () => {
		const { container } = render(LanguageSheet, {
			props: { ...defaultProps, currentLang: 'fr' }
		});

		const selectedOption = container.querySelector('[aria-selected="true"]');
		expect(selectedOption).toBeInTheDocument();
		expect(selectedOption?.textContent).toContain('Français');
	});

	it('calls onSelect handler when a language is chosen', async () => {
		let selectedCode = '';
		const { container } = render(LanguageSheet, {
			props: {
				...defaultProps,
				onSelect: (code: string) => { selectedCode = code; }
			}
		});

		const esButton = container.querySelector('[aria-selected="false"] .language-option') as HTMLElement;
		// Find the Español button specifically
		const buttons = container.querySelectorAll('.language-option');
		let esBtn: HTMLElement | null = null;
		buttons.forEach((btn) => {
			if (btn.textContent?.includes('Español')) esBtn = btn as HTMLElement;
		});
		if (esBtn) await fireEvent.click(esBtn);
		expect(selectedCode).toBe('es');
	});

	it('passes axe accessibility check', async () => {
		const { container } = render(LanguageSheet, { props: defaultProps });
		const results = await axe(container);
		expect(results).toHaveNoViolations();
	});

	it('calls onClose when the dialog fires a native "close" event (e.g. Esc key)', async () => {
		let closed = false;
		const { container } = render(LanguageSheet, {
			props: { ...defaultProps, onClose: () => { closed = true; } }
		});

		const dialog = container.querySelector('dialog') as HTMLDialogElement;
		await fireEvent(dialog, new Event('close'));

		expect(closed).toBe(true);
	});
});
