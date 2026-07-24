import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('$lib/kiosk/kioskConfig.js', () => ({
  INDICATOR_REVEAL_MS: 3000,
  SUBTITLE_ROTATION_MS: 3000,
  SUBTITLE_FADE_MS: 300,
  QR_ROTATION_SECONDS: 20,
  QR_FADE_MS: 400,
  OFFLINE_RETRY_MS: 5000,
  SLEEP_FADE_MS: 800,
  KIOSK_SLEEP_TIMEOUT_MS: 600_000,
  KIOSK_FIXED_QR: false,
  INDICATOR_MODE: 'permanent',
}));

import ConnectivityIndicator from '../../src/lib/components/ConnectivityIndicator.svelte';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function flushPromises() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

describe('ConnectivityIndicator', () => {
  it('renders with green colour (#22c55e) when isOnline=true', () => {
    const { container } = render(ConnectivityIndicator, {
      props: { isOnline: true, mode: 'permanent' }
    });
    const dot = container.querySelector('.connectivity-dot') as HTMLElement;
    expect(dot).toBeTruthy();
    // JSDOM normalizes #22c55e → rgb(34, 197, 94)
    const bg = dot.style.background;
    expect(bg).toMatch(/#22c55e|rgb\(34,\s*197,\s*94\)/);
  });

  it('renders with amber colour (#f59e0b) when isOnline=false', () => {
    const { container } = render(ConnectivityIndicator, {
      props: { isOnline: false, mode: 'permanent' }
    });
    const dot = container.querySelector('.connectivity-dot') as HTMLElement;
    expect(dot).toBeTruthy();
    // JSDOM normalizes #f59e0b → rgb(245, 158, 11)
    const bg = dot.style.background;
    expect(bg).toMatch(/#f59e0b|rgb\(245,\s*158,\s*11\)/);
  });

  it("in mode='permanent' the dot element is always visible", () => {
    const { container } = render(ConnectivityIndicator, {
      props: { isOnline: true, mode: 'permanent' }
    });
    const dot = container.querySelector('.connectivity-dot') as HTMLElement;
    expect(dot).toBeTruthy();
    expect(dot.classList.contains('touch-hidden')).toBe(false);
  });

  it("in mode='touch' the dot is hidden by default", () => {
    const { container } = render(ConnectivityIndicator, {
      props: { isOnline: true, mode: 'touch' }
    });
    const dot = container.querySelector('.connectivity-dot') as HTMLElement;
    expect(dot).toBeTruthy();
    expect(dot.classList.contains('touch-hidden')).toBe(true);
  });

  it("in mode='touch' the dot becomes visible after a touchstart event", async () => {
    vi.useFakeTimers();
    const { container } = render(ConnectivityIndicator, {
      props: { isOnline: true, mode: 'touch' }
    });
    const wrapper = container.querySelector('.indicator-wrapper') as HTMLElement;
    fireEvent.touchStart(wrapper);
    await flushPromises();
    const dot = container.querySelector('.connectivity-dot') as HTMLElement;
    expect(dot.classList.contains('touch-hidden')).toBe(false);
  });

  it("in mode='touch' the dot is hidden again after INDICATOR_REVEAL_MS ms", async () => {
    vi.useFakeTimers();
    const { container } = render(ConnectivityIndicator, {
      props: { isOnline: true, mode: 'touch' }
    });
    const wrapper = container.querySelector('.indicator-wrapper') as HTMLElement;
    fireEvent.touchStart(wrapper);
    await flushPromises();
    // Advance past the reveal timeout (3000ms)
    await vi.advanceTimersByTimeAsync(3001);
    await flushPromises();
    const dot = container.querySelector('.connectivity-dot') as HTMLElement;
    expect(dot.classList.contains('touch-hidden')).toBe(true);
  });

  it('reveal timer is cleared on destroy', () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
    const { container, unmount } = render(ConnectivityIndicator, {
      props: { isOnline: true, mode: 'touch' }
    });
    const wrapper = container.querySelector('.indicator-wrapper') as HTMLElement;
    fireEvent.touchStart(wrapper);
    unmount();
    expect(clearTimeoutSpy).toHaveBeenCalled();
  });
});
