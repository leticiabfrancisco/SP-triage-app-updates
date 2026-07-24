import { render } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import GdprFooter from '../../src/lib/components/GdprFooter.svelte';

describe('GdprFooter', () => {
  it('renders a Privacy Policy link', () => {
    const { getByRole } = render(GdprFooter, { props: {} });
    const link = getByRole('link', { name: /privacy policy/i });
    expect(link).toBeTruthy();
  });

  it('renders a Terms & Conditions link', () => {
    const { getByRole } = render(GdprFooter, { props: {} });
    const link = getByRole('link', { name: /terms/i });
    expect(link).toBeTruthy();
  });

  it('Privacy Policy link opens in a new tab', () => {
    const { getByRole } = render(GdprFooter, { props: {} });
    const link = getByRole('link', { name: /privacy policy/i });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('Terms link opens in a new tab', () => {
    const { getByRole } = render(GdprFooter, { props: {} });
    const link = getByRole('link', { name: /terms/i });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('both links are keyboard-focusable (native anchor elements)', () => {
    const { getAllByRole } = render(GdprFooter, { props: {} });
    const links = getAllByRole('link');
    expect(links.length).toBeGreaterThanOrEqual(2);
    links.forEach((link) => expect(link.tagName).toBe('A'));
  });
});
