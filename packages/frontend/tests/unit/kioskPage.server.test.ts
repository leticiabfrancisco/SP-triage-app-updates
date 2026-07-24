import { describe, it, expect } from 'vitest';

// We test the load function logic directly by importing and calling it
// with a mock event object matching SvelteKit's LoadEvent shape.

// The +page.server.ts load function uses redirect() from @sveltejs/kit
// and url.searchParams, so we mock @sveltejs/kit redirect.

vi.mock('@sveltejs/kit', () => ({
  redirect: (status: number, location: string) => {
    const err = new Error(`Redirect to ${location}`);
    (err as unknown as Record<string, unknown>)['status'] = status;
    (err as unknown as Record<string, unknown>)['location'] = location;
    throw err;
  }
}));

import { vi } from 'vitest';

function makeUrl(params: Record<string, string>): URL {
  const url = new URL('http://localhost/kiosk');
  for (const [key, value] of Object.entries(params)) {
    if (value !== '') url.searchParams.set(key, value);
  }
  return url;
}

async function callLoad(params: Record<string, string>) {
  const { load } = await import('../../src/routes/kiosk/+page.server.js');
  const url = makeUrl(params);
  // Inject empty string params explicitly 
  for (const [key, value] of Object.entries(params)) {
    if (value === '') url.searchParams.set(key, '');
  }
  return load({ url } as unknown as Parameters<typeof load>[0]);
}

describe('kiosk +page.server load', () => {
  it('redirects to /error when airport is missing', async () => {
    await expect(callLoad({ location: 'T5', kiosk_id: 'K-007' })).rejects.toMatchObject({
      location: '/error'
    });
  });

  it('redirects to /error when location is missing', async () => {
    await expect(callLoad({ airport: 'LHR', kiosk_id: 'K-007' })).rejects.toMatchObject({
      location: '/error'
    });
  });

  it('redirects to /error when kiosk_id is empty string', async () => {
    await expect(callLoad({ airport: 'LHR', location: 'T5', kiosk_id: '' })).rejects.toMatchObject({
      location: '/error'
    });
  });

  it('returns config when all three params are present and non-empty', async () => {
    const result = await callLoad({ airport: 'LHR', location: 'T5', kiosk_id: 'K-007' });
    expect(result).toEqual({ config: { airport: 'LHR', location: 'T5', kiosk_id: 'K-007' } });
  });
});
