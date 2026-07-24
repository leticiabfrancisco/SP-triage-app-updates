import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { axe } from 'vitest-axe';
import { toHaveNoViolations } from 'vitest-axe/matchers';

expect.extend({ toHaveNoViolations });

vi.mock('$app/environment', () => ({ browser: true }));

vi.mock('$lib/i18n/messages', () => ({
  t: (lang: string, key: string) => `${lang}:${key}`,
}));

import KioskNextSteps from '$lib/components/KioskNextSteps.svelte';

const PORTAL_URL = 'https://portal.planet.com?utm_source=kiosk&utm_medium=qr&utm_campaign=airport&utm_content=LHR-K-007';

describe('KioskNextSteps.svelte', () => {
  it('renders the Planet logo', () => {
    render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
    const logo = screen.getByAltText('Planet');
    expect(logo).toBeTruthy();
  });

  it('renders a checkmark SVG', () => {
    const { container } = render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('renders "You\'re all set" heading for lang=en', () => {
    render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
    expect(screen.getByRole('heading').textContent).toContain('en:kiosk.success.heading');
  });

  it('renders body text for lang=en', () => {
    const { container } = render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
    expect(container.textContent).toContain('en:kiosk.success.body');
  });

  it('renders an <a> element with an aria-label attribute', () => {
    render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('aria-label');
  });

  it('link has no target="_blank" (opens in same tab)', () => {
    render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
    const link = screen.getByRole('link');
    expect(link).not.toHaveAttribute('target', '_blank');
  });

  it('renders in French when lang=fr', () => {
    render(KioskNextSteps, { props: { lang: 'fr', portalUrl: PORTAL_URL } });
    expect(screen.getByRole('heading').textContent).toContain('fr:kiosk.success.heading');
  });

  describe('UTM attribution (US3)', () => {
    it('href contains utm_source=kiosk', () => {
      render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
      expect(screen.getByRole('link')).toHaveAttribute('href', expect.stringContaining('utm_source=kiosk'));
    });

    it('href contains utm_medium=qr', () => {
      render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
      expect(screen.getByRole('link')).toHaveAttribute('href', expect.stringContaining('utm_medium=qr'));
    });

    it('href contains utm_campaign=airport', () => {
      render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
      expect(screen.getByRole('link')).toHaveAttribute('href', expect.stringContaining('utm_campaign=airport'));
    });

    it('href contains utm_content=LHR-K-007', () => {
      render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
      expect(screen.getByRole('link')).toHaveAttribute('href', expect.stringContaining('utm_content=LHR-K-007'));
    });
  });

  it('has zero WCAG 2.1 AA violations (SC-006)', async () => {
    const { container } = render(KioskNextSteps, { props: { lang: 'en', portalUrl: PORTAL_URL } });
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
