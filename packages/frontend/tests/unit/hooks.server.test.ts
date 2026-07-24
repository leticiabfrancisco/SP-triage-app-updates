import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('hooks.server.ts', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('throws when PUBLIC_PORTAL_URL is undefined', async () => {
    vi.doMock('$env/dynamic/public', () => ({ env: {} }));
    await expect(import('../../src/hooks.server.js')).rejects.toThrow(
      'PUBLIC_PORTAL_URL env var must be set'
    );
  });

  it('does not throw when PUBLIC_PORTAL_URL is set', async () => {
    vi.doMock('$env/dynamic/public', () => ({
      env: { PUBLIC_PORTAL_URL: 'https://portal.test' }
    }));
    const mod = await import('../../src/hooks.server.js');
    expect(typeof mod.handle).toBe('function');
  });
});
