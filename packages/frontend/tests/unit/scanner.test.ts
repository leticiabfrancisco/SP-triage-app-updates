import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock $app/environment — default to server-side (browser = false) for SSR guard tests
vi.mock('$app/environment', () => ({
  browser: false,
}));

describe('scanner.ts — getSdk()', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('getSdk() throws when browser is false (SSR guard)', async () => {
    const { getSdk } = await import('$lib/scanbot/scanner');
    await expect(getSdk()).rejects.toThrow();
  });
});

describe('scanner.ts — getSdk() singleton + checkLicense()', () => {
  beforeEach(() => {
    vi.resetModules();
    // Override browser to true for client-side tests
    vi.doMock('$app/environment', () => ({ browser: true }));
  });

  it('getSdk() returns the same instance on second call (singleton)', async () => {
    const mockSdk = { getLicenseInfo: vi.fn() };
    vi.doMock('scanbot-web-sdk/ui', () => ({
      default: { initialize: vi.fn().mockResolvedValue(mockSdk) },
    }));
    const { getSdk } = await import('$lib/scanbot/scanner');
    const first = await getSdk();
    const second = await getSdk();
    expect(first).toBe(second);
  });

  it('checkLicense() returns true when mock isValid() is true', async () => {
    const mockSdk = {
      getLicenseInfo: vi.fn().mockResolvedValue({ isValid: true }),
    };
    vi.doMock('scanbot-web-sdk/ui', () => ({
      default: { initialize: vi.fn().mockResolvedValue(mockSdk) },
    }));
    const { checkLicense } = await import('$lib/scanbot/scanner');
    expect(await checkLicense(mockSdk as never)).toBe(true);
  });

  it('checkLicense() returns false when mock isValid() is false', async () => {
    const mockSdk = {
      getLicenseInfo: vi.fn().mockResolvedValue({ isValid: false }),
    };
    vi.doMock('scanbot-web-sdk/ui', () => ({
      default: { initialize: vi.fn().mockResolvedValue(mockSdk) },
    }));
    const { checkLicense } = await import('$lib/scanbot/scanner');
    expect(await checkLicense(mockSdk as never)).toBe(false);
  });
});
