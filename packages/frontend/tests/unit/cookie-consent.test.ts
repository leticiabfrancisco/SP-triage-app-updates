import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, beforeEach } from 'vitest';
import CookieConsent from '../../src/lib/components/CookieConsent.svelte';

const KEY = 'planet_cookie_consent';

beforeEach(() => {
  localStorage.clear();
});

describe('CookieConsent', () => {
  it('renders the banner when no consent flag is set', () => {
    const { getByRole } = render(CookieConsent, { props: {} });
    expect(getByRole('dialog')).toBeTruthy();
  });

  it('does not render the banner when consent flag is already set', () => {
    localStorage.setItem(KEY, 'accepted');
    const { queryByRole } = render(CookieConsent, { props: {} });
    expect(queryByRole('dialog')).toBeNull();
  });

  it('stores "accepted" and hides banner when Accept is clicked', async () => {
    const { getByRole, queryByRole } = render(CookieConsent, { props: {} });
    await fireEvent.click(getByRole('button', { name: /accept/i }));
    expect(localStorage.getItem(KEY)).toBe('accepted');
    expect(queryByRole('dialog')).toBeNull();
  });

  it('stores "declined" and hides banner when Decline is clicked', async () => {
    const { getByRole, queryByRole } = render(CookieConsent, { props: {} });
    await fireEvent.click(getByRole('button', { name: /decline/i }));
    expect(localStorage.getItem(KEY)).toBe('declined');
    expect(queryByRole('dialog')).toBeNull();
  });

  it('both buttons are keyboard-activatable (native button elements)', () => {
    const { getAllByRole } = render(CookieConsent, { props: {} });
    const buttons = getAllByRole('button');
    expect(buttons.length).toBeGreaterThanOrEqual(2);
    buttons.forEach((btn) => expect(btn.tagName).toBe('BUTTON'));
  });
});
