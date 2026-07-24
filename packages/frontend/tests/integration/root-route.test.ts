import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'test-secret-32-chars-long-enough!';

vi.mock('$env/dynamic/private', () => ({
  env: {
    API_BASE_URL: 'http://localhost:3000',
    INTERNAL_API_KEY: 'test-internal-api-key',
    JWT_SECRET: 'test-secret-32-chars-long-enough!'
  }
}));

import { load } from '../../src/routes/+page.server.js';
import { load as layoutLoad } from '../../src/routes/+layout.server.js';

// Helper: build a minimal LoadEvent-compatible arg for the page server
function makePageLoadEvent(search = '') {
  const url = new URL(`http://localhost/${search}`);
  return {
    url,
    params: {},
    locals: {},
    route: { id: '/' },
    depends: () => {},
    untrack: <T>(fn: () => T) => fn(),
    parent: async () => ({}),
    cookies: {} as never,
    request: new Request(`http://localhost/${search}`),
    setHeaders: () => {},
    isDataRequest: false,
    isSubRequest: false,
  } as Parameters<typeof load>[0];
}

// JWT token factory: creates a structurally valid JWT (fake signature — decodeToken ignores it)
function makeToken(payload: Record<string, unknown>): string {
  const header = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${payloadB64}.fake-sig`;
}

const FUTURE = Math.floor(Date.now() / 1000) + 3600;
const PAST   = Math.floor(Date.now() / 1000) - 3600;

const VALID_FORM_SCAN        = makeToken({ process: 'form-scan',         ref: 'TF-001', exp: FUTURE });
const VALID_KIOSK            = makeToken({ process: 'kiosk-verification', ref: 'TF-001', exp: FUTURE });
const UNKNOWN_PROCESS_TOKEN  = makeToken({ process: 'unknown-process',   ref: 'TF-001', exp: FUTURE });
const EXPIRED_TOKEN          = makeToken({ process: 'form-scan',         ref: 'TF-001', exp: PAST   });

// Helper: assert a redirect is thrown by the load function
async function expectRedirect(search: string, location = '/error') {
  try {
    await load(makePageLoadEvent(search));
    throw new Error('Expected redirect, but load() returned normally');
  } catch (e: unknown) {
    if (e instanceof Error) throw e;
    expect(e).toMatchObject({ status: 302, location });
  }
}

// Default fetch mock: keeps proof-of-presence and session-exchange calls harmless for tests
// that don't care about them; individual tests override global.fetch as needed.
beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({})
  }) as unknown as typeof fetch;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('root route — +page.server.ts', () => {
  it('redirects when no token is present (GET /)', async () => {
    await expectRedirect('');
  });

  it('redirects when token is empty string (GET /?t=)', async () => {
    await expectRedirect('?t=');
  });

  it('redirects when token is whitespace-only (GET /?t=%20)', async () => {
    await expectRedirect('?t=%20');
  });

  it('redirects when token is not a valid JWT (GET /?t=bad)', async () => {
    await expectRedirect('?t=bad');
  });

  it('redirects when token has an unknown process', async () => {
    await expectRedirect(`?t=${UNKNOWN_PROCESS_TOKEN}`);
  });

  // Expired token: decodeToken() does not verify expiry — that is the layout's job (jwt.verify).
  // We confirm that an expired but structurally valid token with a valid process passes the
  // page server guard, as the layout would have already rejected it before reaching this point.
  it('page server accepts expired token with valid process (expiry checked by layout)', async () => {
    const result = await load(makePageLoadEvent(`?t=${EXPIRED_TOKEN}`));
    expect(result).toMatchObject({ process: 'form-scan' });
  });

  it('returns token and process for valid form-scan token (GET /?t={valid-form-scan})', async () => {
    const result = await load(makePageLoadEvent(`?t=${VALID_FORM_SCAN}`));
    expect(result).toMatchObject({ token: VALID_FORM_SCAN, process: 'form-scan' });
  });

  it('returns token and process for valid kiosk-verification token (GET /?t={valid-kiosk})', async () => {
    const result = await load(makePageLoadEvent(`?t=${VALID_KIOSK}`));
    expect(result).toMatchObject({ token: VALID_KIOSK, process: 'kiosk-verification' });
  });
});

describe('root route — proof of presence (US1)', () => {
  const KIOSK_TOKEN = makeToken({
    process: 'kiosk-verification',
    ref: 'K-007',
    exp: FUTURE,
    airport: 'LHR',
    kiosk_id: 'K-007',
    location: 'Terminal 5 Departure Hall',
    qr_instance_id: '550e8400-e29b-41d4-a716-446655440000'
  });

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

  it('kiosk-verification token triggers a presence fetch call', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    await load(makePageLoadEvent(`?t=${KIOSK_TOKEN}`));
    const presenceCalls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.filter(
      ([url]) => url === 'http://localhost:3000/api/presence/record'
    );
    expect(presenceCalls).toHaveLength(1);
    const [url, init] = presenceCalls[0];
    expect(url).toBe('http://localhost:3000/api/presence/record');
    expect((init as RequestInit).method).toBe('POST');
    expect((init as RequestInit).headers).toMatchObject({ 'x-api-key': 'test-internal-api-key' });
    expect(consoleInfoSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'proof-of-presence', outcome: 'recorded' })
    );
  });

  it('form-scan token does not trigger a presence fetch call', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    await load(makePageLoadEvent(`?t=${VALID_FORM_SCAN}`));
    const presenceCalls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.filter(
      ([url]) => url === 'http://localhost:3000/api/presence/record'
    );
    expect(presenceCalls).toHaveLength(0);
  });

  it('presence fetch exceeding 500ms times out, logs a warning, and load still returns normally', async () => {
    global.fetch = vi.fn(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve({ ok: true }), 600);
        })
    ) as unknown as typeof fetch;
    const result = await load(makePageLoadEvent(`?t=${KIOSK_TOKEN}`));
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'proof-of-presence', outcome: 'timed_out' })
    );
    expect(result).toMatchObject({ token: KIOSK_TOKEN, process: 'kiosk-verification' });
  }, 2000);

  it('presence fetch API error logs an error and load still returns normally', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    const result = await load(makePageLoadEvent(`?t=${KIOSK_TOKEN}`));
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.objectContaining({ component: 'proof-of-presence', outcome: 'errored' })
    );
    expect(result).toMatchObject({ token: KIOSK_TOKEN, process: 'kiosk-verification' });
  });
});

describe('root route — session exchange (US1/US2)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  function mockFetchWithExchangeToken(extendedToken: string) {
    global.fetch = vi.fn((url: string) => {
      if (url === 'http://localhost:3000/api/session/exchange') {
        return Promise.resolve({ status: 200, ok: true, json: async () => ({ token: extendedToken }) });
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => ({}) });
    }) as unknown as typeof fetch;
  }

  it('data.token returned from load is the extended token (not the original) for a kiosk token', async () => {
    mockFetchWithExchangeToken('extended-kiosk-token');
    const result = await load(makePageLoadEvent(`?t=${VALID_KIOSK}`));
    expect(result).toMatchObject({ token: 'extended-kiosk-token', process: 'kiosk-verification' });
  });

  it('exchange is invoked exactly once per load call', async () => {
    mockFetchWithExchangeToken('extended-kiosk-token');
    await load(makePageLoadEvent(`?t=${VALID_KIOSK}`));
    const exchangeCalls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.filter(
      ([url]) => url === 'http://localhost:3000/api/session/exchange'
    );
    expect(exchangeCalls).toHaveLength(1);
  });

  it('exchange is invoked for form-scan too (not just kiosk-verification)', async () => {
    mockFetchWithExchangeToken('extended-form-scan-token');
    const result = await load(makePageLoadEvent(`?t=${VALID_FORM_SCAN}`));
    const exchangeCalls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.filter(
      ([url]) => url === 'http://localhost:3000/api/session/exchange'
    );
    expect(exchangeCalls).toHaveLength(1);
    expect(result).toMatchObject({ token: 'extended-form-scan-token', process: 'form-scan' });
  });

  it('falls back to the original token when the exchange call fails/times out', async () => {
    global.fetch = vi.fn((url: string) => {
      if (url === 'http://localhost:3000/api/session/exchange') {
        return Promise.reject(new Error('network down'));
      }
      return Promise.resolve({ ok: true, status: 200, json: async () => ({}) });
    }) as unknown as typeof fetch;

    const result = await load(makePageLoadEvent(`?t=${VALID_FORM_SCAN}`));
    expect(result).toMatchObject({ token: VALID_FORM_SCAN, process: 'form-scan' });
  });
});

describe('root route — extended token passes final validation (US1 Acceptance Scenario 2)', () => {
  it('an extended token (exp = now + SESSION_EXTEND_SECONDS) passes +layout.server.ts validation instead of redirecting', async () => {
    const extendedToken = jwt.sign(
      { process: 'kiosk-verification', ref: 'K-1', exp: Math.floor(Date.now() / 1000) + 7200 },
      JWT_SECRET,
      { algorithm: 'HS256' }
    );
    const url = new URL(`http://localhost/en/kiosk-verification?t=${extendedToken}`);
    const result = await layoutLoad({ url } as unknown as Parameters<typeof layoutLoad>[0]);
    expect(result).toMatchObject({ token: extendedToken });
  });
});
