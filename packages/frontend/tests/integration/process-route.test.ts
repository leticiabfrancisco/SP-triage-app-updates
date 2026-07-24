import { describe, it, expect, vi } from 'vitest';
import { load } from '../../src/routes/[lang]/[process]/+page.server.js';

// Mock the DB pool — use vi.hoisted to avoid TDZ issues with vi.mock hoisting
const mockQuery = vi.hoisted(() => vi.fn().mockResolvedValue({ rows: [] }));
vi.mock('$lib/server/db', () => ({
  pool: { query: mockQuery },
}));

function makeLoadEvent(lang: string, process: string, search = '') {
  const url = new URL(`http://localhost/${lang}/${process}${search}`);
  return {
    url,
    params: { lang, process },
    locals: {},
    route: { id: '/[lang]/[process]' },
    depends: () => {},
    untrack: <T>(fn: () => T) => fn(),
    parent: async () => ({}),
    cookies: {} as never,
    request: new Request(`http://localhost/${lang}/${process}${search}`),
    setHeaders: () => {},
    isDataRequest: false,
    isSubRequest: false,
  } as Parameters<typeof load>[0];
}

function makeToken(payload: Record<string, unknown>): string {
  const header = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${payloadB64}.fake-sig`;
}

const FUTURE = Math.floor(Date.now() / 1000) + 3600;

const VALID_FORM_SCAN = makeToken({ process: 'form-scan',         ref: 'TF-001', exp: FUTURE });
const VALID_KIOSK     = makeToken({ process: 'kiosk-verification', ref: 'TF-001', exp: FUTURE });

async function expectRedirect(
  lang: string,
  process: string,
  search: string,
  location = '/error'
) {
  try {
    await load(makeLoadEvent(lang, process, search));
    throw new Error('Expected redirect, but load() returned normally');
  } catch (e: unknown) {
    if (e instanceof Error) throw e;
    expect(e).toMatchObject({ status: 302, location });
  }
}

describe('process route — [lang]/[process]/+page.server.ts', () => {
  it('returns 200 with language data for valid form-scan route', async () => {
    const result = await load(makeLoadEvent('en', 'form-scan', `?t=${VALID_FORM_SCAN}`));
    expect(result).toMatchObject({ process: 'form-scan', token: VALID_FORM_SCAN });
    expect(result.language).toMatchObject({ code: 'en', dir: 'ltr' });
  });

  it('returns 200 with rtl language data for valid kiosk-verification with Arabic', async () => {
    const result = await load(makeLoadEvent('ar', 'kiosk-verification', `?t=${VALID_KIOSK}`));
    expect(result.language).toMatchObject({ code: 'ar', dir: 'rtl' });
  });

  it('redirects when lang code is unknown (GET /xx/form-scan?t={valid})', async () => {
    await expectRedirect('xx', 'form-scan', `?t=${VALID_FORM_SCAN}`);
  });

  it('redirects when process in URL does not match token process', async () => {
    // Token says form-scan but URL says kiosk-verification
    await expectRedirect('en', 'kiosk-verification', `?t=${VALID_FORM_SCAN}`);
  });

  it('redirects when process is unrecognised (GET /en/unknown-process?t={valid})', async () => {
    await expectRedirect('en', 'unknown-process', `?t=${VALID_FORM_SCAN}`);
  });

  it('redirects when no token is present (GET /en/form-scan)', async () => {
    await expectRedirect('en', 'form-scan', '');
  });

  // T031: alreadyScanned flag when a prior success record exists for the ref
  it('returns alreadyScanned: true when success scan record exists for JWT ref', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ id: 'some-id' }] });
    const result = await load(makeLoadEvent('en', 'form-scan', `?t=${VALID_FORM_SCAN}`));
    expect((result as Record<string, unknown>).alreadyScanned).toBe(true);
  });

  it('returns alreadyScanned: false when no success scan record exists', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const result = await load(makeLoadEvent('en', 'form-scan', `?t=${VALID_FORM_SCAN}`));
    expect((result as Record<string, unknown>).alreadyScanned).toBe(false);
  });
});
