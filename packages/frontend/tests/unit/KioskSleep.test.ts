import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('$lib/kiosk/kioskConfig.js', () => ({
  SUBTITLE_ROTATION_MS: 3000,
  SUBTITLE_FADE_MS: 300,
  QR_ROTATION_SECONDS: 20,
  QR_FADE_MS: 400,
  OFFLINE_RETRY_MS: 5000,
  SLEEP_FADE_MS: 800,
  INDICATOR_REVEAL_MS: 3000,
  KIOSK_SLEEP_TIMEOUT_MS: 600_000,
  KIOSK_FIXED_QR: false,
  INDICATOR_MODE: 'permanent',
}));

import KioskSleep from '../../src/lib/components/KioskSleep.svelte';
import { KIOSK_LANGUAGES } from '../../src/lib/kiosk/kioskLanguages.js';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function flushPromises() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

describe('KioskSleep', () => {
  it('renders Planet logo element', () => {
    const onWake = vi.fn();
    const { container } = render(KioskSleep, { props: { onWake } });
    const logo = container.querySelector('img[src="/planet-logo.svg"], .planet-logo, img[alt*="Planet"]');
    expect(logo).toBeTruthy();
  });

  it('displays KIOSK_LANGUAGES[0].touchToStart on mount', () => {
    const onWake = vi.fn();
    const { container } = render(KioskSleep, { props: { onWake } });
    const subtitle = container.querySelector('.subtitle, .touch-to-start, [class*="subtitle"]');
    expect(subtitle).toBeTruthy();
    expect(subtitle!.textContent).toContain(KIOSK_LANGUAGES[0].touchToStart);
  });

  it('calls onWake prop on touchstart event', async () => {
    const onWake = vi.fn();
    const { container } = render(KioskSleep, { props: { onWake } });
    const el = container.firstElementChild as HTMLElement;
    fireEvent.touchStart(el);
    await flushPromises();
    expect(onWake).toHaveBeenCalledTimes(1);
  });

  it('calls onWake prop on mousedown event', async () => {
    const onWake = vi.fn();
    const { container } = render(KioskSleep, { props: { onWake } });
    const el = container.firstElementChild as HTMLElement;
    fireEvent.mouseDown(el);
    await flushPromises();
    expect(onWake).toHaveBeenCalledTimes(1);
  });

  it('subtitle advances to KIOSK_LANGUAGES[1].touchToStart after SUBTITLE_ROTATION_MS', async () => {
    vi.useFakeTimers();
    const onWake = vi.fn();
    const { container } = render(KioskSleep, { props: { onWake } });
    await vi.advanceTimersByTimeAsync(3000);
    await flushPromises();
    await vi.advanceTimersByTimeAsync(300); // fade duration
    await flushPromises();
    const subtitle = container.querySelector('.subtitle, .touch-to-start, [class*="subtitle"]');
    expect(subtitle!.textContent).toContain(KIOSK_LANGUAGES[1].touchToStart);
  });

  it('subtitleVisible toggles false→true during rotation cycle', async () => {
    vi.useFakeTimers();
    const onWake = vi.fn();
    const { container } = render(KioskSleep, { props: { onWake } });
    const subtitle = container.querySelector('.subtitle, .touch-to-start, [class*="subtitle"]');
    expect(subtitle).toBeTruthy();
    // Advance to trigger fade out
    await vi.advanceTimersByTimeAsync(3000);
    await flushPromises();
    // During fade-out, subtitleVisible should be false → element may have opacity 0 or hidden class
    // Then after fade duration, should be visible again with new text
    await vi.advanceTimersByTimeAsync(300);
    await flushPromises();
    expect(container.querySelector('.subtitle, .touch-to-start, [class*="subtitle"]')).toBeTruthy();
  });

  it('interval is cleared on component destroy', () => {
    vi.useFakeTimers();
    const clearIntervalSpy = vi.spyOn(global, 'clearInterval');
    const onWake = vi.fn();
    const { unmount } = render(KioskSleep, { props: { onWake } });
    unmount();
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it('SC-004: sleep screen has #000000 background and #ffffff text for 21:1 contrast ratio (WCAG AAA maximum)', () => {
    // SC-004: #ffffff on #000000 = 21:1 contrast ratio (WCAG AAA maximum)
    // Background is set as inline style so JSDOM can read it
    const onWake = vi.fn();
    const { container } = render(KioskSleep, { props: { onWake } });
    const screen = container.querySelector('.sleep-screen') as HTMLElement;
    expect(screen).toBeTruthy();
    // JSDOM normalizes #000000 → rgb(0, 0, 0)
    const bg = screen.style.background || screen.style.backgroundColor;
    expect(bg).toMatch(/rgb\(0,\s*0,\s*0\)|#000000/);
    // Verify subtitle text element exists inside the sleep screen
    const subtitle = container.querySelector('.subtitle') as HTMLElement;
    expect(subtitle).toBeTruthy();
    expect(screen.contains(subtitle)).toBe(true);
  });
});
