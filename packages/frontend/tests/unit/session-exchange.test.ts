import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('$env/dynamic/private', () => ({
  env: {
    API_BASE_URL: 'http://localhost:3000',
    INTERNAL_API_KEY: 'test-internal-api-key'
  }
}));

import { exchangeSession } from '../../src/lib/server/session-exchange.js';

let consoleInfoSpy: ReturnType<typeof vi.spyOn>;
let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  consoleInfoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
  consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('exchangeSession', () => {
  it('returns the extended token from a 200 response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({ token: 'extended-token' })
    }) as unknown as typeof fetch;

    const result = await exchangeSession('original-token');
    expect(result).toBe('extended-token');
    expect(consoleInfoSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'session-exchange', outcome: 'extended' })
    );
  });

  it('returns the original token and logs outcome: skipped, reason: timeout when the call exceeds 500ms', async () => {
    global.fetch = vi.fn(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve({ status: 200, json: async () => ({ token: 'x' }) }), 600);
        })
    ) as unknown as typeof fetch;

    const result = await exchangeSession('original-token');
    expect(result).toBe('original-token');
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'session-exchange', outcome: 'skipped', reason: 'timeout' })
    );
  }, 2000);

  it('returns the original token and logs outcome: skipped, reason: expired on a 401 { error: expired } response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 401,
      json: async () => ({ error: 'expired' })
    }) as unknown as typeof fetch;

    const result = await exchangeSession('original-token');
    expect(result).toBe('original-token');
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'session-exchange', outcome: 'skipped', reason: 'expired' })
    );
  });

  it('returns the original token and logs outcome: skipped, reason: invalid on a 401 { error: invalid } response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 401,
      json: async () => ({ error: 'invalid' })
    }) as unknown as typeof fetch;

    const result = await exchangeSession('original-token');
    expect(result).toBe('original-token');
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'session-exchange', outcome: 'skipped', reason: 'invalid' })
    );
  });

  it('returns the original token and logs outcome: skipped, reason: error when fetch rejects (network error)', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('network down')) as unknown as typeof fetch;

    const result = await exchangeSession('original-token');
    expect(result).toBe('original-token');
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'session-exchange', outcome: 'skipped', reason: 'error' })
    );
  });

  it('returns the original token and logs outcome: skipped, reason: error when the response is non-JSON/unexpected shape', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => {
        throw new Error('bad json');
      }
    }) as unknown as typeof fetch;

    const result = await exchangeSession('original-token');
    expect(result).toBe('original-token');
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'session-exchange', outcome: 'skipped', reason: 'error' })
    );
  });

  it('never throws under any condition', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('boom')) as unknown as typeof fetch;
    await expect(exchangeSession('original-token')).resolves.toBe('original-token');
  });
});
