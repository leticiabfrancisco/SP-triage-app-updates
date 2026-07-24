import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';

vi.mock('@sveltejs/kit', async () => {
  const actual = await vi.importActual<typeof import('@sveltejs/kit')>('@sveltejs/kit');
  return {
    ...actual,
    redirect: (status: number, location: string) => {
      const err = new Error(`Redirect to ${location}`);
      (err as unknown as Record<string, unknown>)['status'] = status;
      (err as unknown as Record<string, unknown>)['location'] = location;
      throw err;
    }
  };
});

const JWT_SECRET = 'test-secret-32-chars-long-enough!';
vi.mock('$env/dynamic/private', () => ({ env: { JWT_SECRET: 'test-secret-32-chars-long-enough!' } }));

function makeUrl(pathname: string, params: Record<string, string> = {}): URL {
  const url = new URL(`http://localhost${pathname}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url;
}

async function callLoad(pathname: string, params: Record<string, string> = {}) {
  // Re-import to avoid module caching issues with mocks
  const mod = await import('../../src/routes/+layout.server.js');
  const url = makeUrl(pathname, params);
  return mod.load({ url } as unknown as Parameters<typeof mod.load>[0]);
}

describe('+layout.server load', () => {
  it('returns isKiosk: true for /kiosk pathname', async () => {
    const result = await callLoad('/kiosk');
    expect((result as Record<string, unknown>).isKiosk).toBe(true);
  });

  it('returns isKiosk: false for / pathname', async () => {
    const result = await callLoad('/');
    expect((result as Record<string, unknown>).isKiosk).toBe(false);
  });

  it('returns isKiosk: false for /en/form-scan pathname', async () => {
    const result = await callLoad('/en/form-scan');
    expect((result as Record<string, unknown>).isKiosk).toBe(false);
  });

  it('token field is still present in the return value', async () => {
    const result = await callLoad('/');
    expect(result).toHaveProperty('token');
  });
});

describe('+layout.server load — expired vs. invalid logging (US3)', () => {
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('an expired-but-validly-signed token still redirects to /error and logs a console.warn with reason: expired', async () => {
    const expiredToken = jwt.sign(
      { process: 'form-scan', ref: 'TF-1', exp: Math.floor(Date.now() / 1000) - 10 },
      JWT_SECRET,
      { algorithm: 'HS256' }
    );

    await expect(callLoad('/', { t: expiredToken })).rejects.toMatchObject({ status: 302, location: '/error' });
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'session-validation', outcome: 'rejected', reason: 'expired' })
    );
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('a tampered token still redirects to /error and logs a console.error with reason: invalid', async () => {
    const token = jwt.sign(
      { process: 'form-scan', ref: 'TF-2', exp: Math.floor(Date.now() / 1000) + 3600 },
      JWT_SECRET,
      { algorithm: 'HS256' }
    );
    const tampered = token.slice(0, -4) + 'XXXX';

    await expect(callLoad('/', { t: tampered })).rejects.toMatchObject({ status: 302, location: '/error' });
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'session-validation', outcome: 'rejected', reason: 'invalid' })
    );
    expect(consoleWarnSpy).not.toHaveBeenCalled();
  });
});
