import { render } from '@testing-library/svelte';
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

vi.mock('$lib/utils/generateQrWithLogo.js', () => ({
  generateQrWithLogo: vi.fn().mockRejectedValue(new Error('no qr in test'))
}));

beforeAll(() => {
  vi.useFakeTimers();
  vi.spyOn(global, 'fetch').mockResolvedValue(
    new Response(JSON.stringify({ error: 'bad' }), { status: 500 })
  );
});

afterAll(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

import KioskPage from '../../src/routes/kiosk/+page.svelte';

const mockData = {
  config: { airport: 'LHR', location: 'T5', kiosk_id: 'K-007' }
};

describe('Kiosk +page.svelte', () => {
  it('renders Planet logo img with src="/planet-logo.svg"', () => {
    const { container } = render(KioskPage, { props: { data: mockData } });
    const logo = container.querySelector('img[src="/planet-logo.svg"]');
    expect(logo).toBeTruthy();
  });

  it('renders connectivity indicator element', () => {
    const { container } = render(KioskPage, { props: { data: mockData } });
    const dot = container.querySelector('.connectivity-dot');
    expect(dot).toBeTruthy();
  });
});

