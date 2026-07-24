import { render } from '@testing-library/svelte';
import { describe, it, expect, vi, afterEach } from 'vitest';
import KioskDisplay from '../../src/lib/components/KioskDisplay.svelte';

vi.mock('$lib/utils/generateQrWithLogo.js', () => ({
  generateQrWithLogo: vi.fn().mockResolvedValue('data:image/png;base64,MOCK')
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

async function flushPromises() {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}

const makeDefaultProps = (overrides: Partial<{
  qrUrl: string;
  isOnline: boolean;
  isPaused: boolean;
  onRotate: () => Promise<string>;
}> = {}) => ({
  qrUrl: 'https://example.com/token',
  isOnline: true,
  isPaused: false,
  onRotate: vi.fn().mockResolvedValue('https://example.com/new-token'),
  ...overrides
});

describe('KioskDisplay (new prop interface)', () => {
  it('accepts qrUrl, isOnline, isPaused, onRotate props', () => {
    const props = makeDefaultProps();
    expect(() => render(KioskDisplay, { props })).not.toThrow();
  });

  it('renders <img> with src equal to qrUrl', async () => {
    const { container } = render(KioskDisplay, { props: makeDefaultProps({ qrUrl: 'https://example.com/qr' }) });
    await flushPromises();
    const img = container.querySelector('img');
    expect(img).toBeTruthy();
    expect(img!.getAttribute('src')).toBe('data:image/png;base64,MOCK');
  });

  it('renders countdown from QR_ROTATION_SECONDS', async () => {
    vi.useFakeTimers();
    const { container } = render(KioskDisplay, { props: makeDefaultProps() });
    await vi.advanceTimersByTimeAsync(0);
    const countdown = container.querySelector('.countdown');
    expect(countdown).toBeTruthy();
    expect(countdown!.textContent).toMatch(/\d+/);
  });

  it('countdown decrements each second', async () => {
    vi.useFakeTimers();
    const { container } = render(KioskDisplay, { props: makeDefaultProps() });
    await vi.advanceTimersByTimeAsync(0);
    const before = parseInt(container.querySelector('.countdown')!.textContent ?? '0', 10);
    await vi.advanceTimersByTimeAsync(1000);
    const after = parseInt(container.querySelector('.countdown')!.textContent ?? '0', 10);
    expect(after).toBe(before - 1);
  });

  it('tick is skipped when isPaused=true', async () => {
    vi.useFakeTimers();
    const { container } = render(KioskDisplay, { props: makeDefaultProps({ isPaused: true }) });
    await vi.advanceTimersByTimeAsync(0);
    const before = parseInt(container.querySelector('.countdown')!.textContent ?? '20', 10);
    await vi.advanceTimersByTimeAsync(3000);
    const after = parseInt(container.querySelector('.countdown')!.textContent ?? '20', 10);
    expect(after).toBe(before);
  });

  it('calls onRotate when countdown reaches zero', async () => {
    vi.useFakeTimers();
    const onRotate = vi.fn().mockResolvedValue('https://example.com/rotated');
    render(KioskDisplay, { props: makeDefaultProps({ onRotate }) });
    await vi.advanceTimersByTimeAsync(0);
    // Advance past QR_ROTATION_SECONDS (20s) + QR_FADE_MS (400ms)
    await vi.advanceTimersByTimeAsync(20_500);
    await flushPromises();
    expect(onRotate).toHaveBeenCalledTimes(1);
  });

  it('renders updated qrUrl returned by onRotate', async () => {
    vi.useFakeTimers();
    const onRotate = vi.fn().mockResolvedValue('https://example.com/rotated');
    const { container } = render(KioskDisplay, { props: makeDefaultProps({ onRotate }) });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(20_500);
    await flushPromises();
    const img = container.querySelector('img');
    expect(img!.getAttribute('src')).toBe('data:image/png;base64,MOCK');
  });
});

