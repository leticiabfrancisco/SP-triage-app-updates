import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import PlaceholderBox from '$lib/components/PlaceholderBox.svelte';

describe('PlaceholderBox component', () => {
	it('renders at the given width/height with no layout shift risk (fixed inline size)', () => {
		const { container } = render(PlaceholderBox, { props: { width: 240, height: 180 } });
		const box = container.querySelector('.placeholder-box') as HTMLElement;
		expect(box.style.width).toBe('240px');
		expect(box.style.height).toBe('180px');
	});

	it('uses existing design-system neutral/surface tokens and radius conventions', () => {
		const { container } = render(PlaceholderBox, { props: { width: 200, height: 200 } });
		const box = container.querySelector('.placeholder-box') as HTMLElement;
		const styles = getComputedStyle(box);
		expect(styles.borderRadius).toBe('12px');
	});

	it('accepts an optional accessible label', () => {
		const { getByLabelText } = render(PlaceholderBox, {
			props: { width: 200, height: 200, label: 'Illustration unavailable' }
		});
		expect(getByLabelText('Illustration unavailable')).toBeInTheDocument();
	});

	it('is hidden from assistive tech when no label is provided', () => {
		const { container } = render(PlaceholderBox, { props: { width: 200, height: 200 } });
		const box = container.querySelector('.placeholder-box') as HTMLElement;
		expect(box.getAttribute('aria-hidden')).toBe('true');
	});
});
