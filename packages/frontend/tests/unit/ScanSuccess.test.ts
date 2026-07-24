import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ScanSuccess from '$lib/components/ScanSuccess.svelte';
import { t } from '$lib/i18n/messages';

const PORTAL_URL = 'https://portal.planet.com';

describe('ScanSuccess.svelte', () => {
  it('renders success.title as a heading', () => {
    const { container } = render(ScanSuccess, {
      props: { lang: 'en', portalUrl: PORTAL_URL },
    });
    const h1 = container.querySelector('h1');
    expect(h1?.textContent).toBe(t('en', 'success.title'));
  });

  it('success.title English value is "Form scanned successfully"', () => {
    expect(t('en', 'success.title')).toBe('Form scanned successfully');
  });

  it('renders success.next_steps text', () => {
    const { getByText } = render(ScanSuccess, {
      props: { lang: 'en', portalUrl: PORTAL_URL },
    });
    expect(getByText(t('en', 'success.next_steps'))).toBeTruthy();
  });

  it('CTA renders with portalUrl as the href', () => {
    const { container } = render(ScanSuccess, {
      props: { lang: 'en', portalUrl: PORTAL_URL },
    });
    const link = container.querySelector('a');
    expect(link?.getAttribute('href')).toBe(PORTAL_URL);
  });

  it('CTA does not have target="_blank" (same tab)', () => {
    const { container } = render(ScanSuccess, {
      props: { lang: 'en', portalUrl: PORTAL_URL },
    });
    const link = container.querySelector('a');
    expect(link?.getAttribute('target')).not.toBe('_blank');
  });

  it('CTA has an accessible aria-label', () => {
    const { container } = render(ScanSuccess, {
      props: { lang: 'en', portalUrl: PORTAL_URL },
    });
    const link = container.querySelector('a');
    expect(link?.getAttribute('aria-label')).toBeTruthy();
  });

  it('renders Arabic success title when lang="ar"', () => {
    const { container } = render(ScanSuccess, {
      props: { lang: 'ar', portalUrl: PORTAL_URL },
    });
    const h1 = container.querySelector('h1');
    expect(h1?.textContent).toBe(t('ar', 'success.title'));
  });
});
