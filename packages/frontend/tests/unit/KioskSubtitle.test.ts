import { render } from '@testing-library/svelte';
import { describe, it, expect, vi, afterEach } from 'vitest';
import KioskSubtitle from '../../src/lib/components/KioskSubtitle.svelte';

afterEach(() => {
  vi.useRealTimers();
});

describe('KioskSubtitle', () => {
  it('renders first language subtitle text on mount', () => {
    vi.useFakeTimers();
    const { container } = render(KioskSubtitle);
    const p = container.querySelector('p');
    expect(p).toBeTruthy();
    // Should show first entry (en) text — "Scan to start your tax refund"
    expect(p!.textContent).toMatch(/Scan to start your tax refund/i);
  });

  it('advances to next language after 3s', async () => {
    vi.useFakeTimers();
    const { container } = render(KioskSubtitle);
    const p = container.querySelector('p');
    const initialText = p!.textContent;
    // Advance through one full cycle: 3000ms interval + 300ms fade
    await vi.advanceTimersByTimeAsync(3400);
    const newP = container.querySelector('p');
    expect(newP).toBeTruthy();
    // Text should have changed from English to next language
    expect(newP!.textContent).not.toBe(initialText);
  });

  it('renders dir="rtl" attribute when Arabic entry is active', async () => {
    vi.useFakeTimers();
    const { container } = render(KioskSubtitle);
    // Arabic is index 4, need 4 complete cycles
    // Each cycle: 3000ms interval + 300ms fade = 3300ms
    await vi.advanceTimersByTimeAsync(3300 * 4 + 200);
    const p = container.querySelector('p');
    // At index 4 (ar), dir should be rtl
    expect(p!.getAttribute('dir')).toBe('rtl');
  });

  it('cleans up interval on destroy', () => {
    vi.useFakeTimers();
    const clearIntervalSpy = vi.spyOn(global, 'clearInterval');
    const { unmount } = render(KioskSubtitle);
    unmount();
    expect(clearIntervalSpy).toHaveBeenCalled();
  });
});

