import { describe, it, expect, beforeEach, vi } from 'vitest';

// Helper to re-import the module under a specific env
async function loadConfig(env: Record<string, string | undefined>) {
  vi.resetModules();
  vi.stubEnv('PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS', env['PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS'] ?? '');
  vi.stubEnv('PUBLIC_KIOSK_FIXED_QR', env['PUBLIC_KIOSK_FIXED_QR'] ?? '');
  vi.stubEnv('PUBLIC_KIOSK_INDICATOR_MODE', env['PUBLIC_KIOSK_INDICATOR_MODE'] ?? '');
  const mod = await import('../../src/lib/kiosk/kioskConfig.js?t=' + Date.now());
  return mod;
}

describe('kioskConfig', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  describe('KIOSK_SLEEP_TIMEOUT_MS', () => {
    it('defaults to 600 000 ms when env is unset', async () => {
      const { KIOSK_SLEEP_TIMEOUT_MS } = await loadConfig({});
      expect(KIOSK_SLEEP_TIMEOUT_MS).toBe(600_000);
    });

    it('is 0 when PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=0', async () => {
      const { KIOSK_SLEEP_TIMEOUT_MS } = await loadConfig({
        PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS: '0'
      });
      expect(KIOSK_SLEEP_TIMEOUT_MS).toBe(0);
    });

    it('falls back to 600 000 when env is NaN', async () => {
      const { KIOSK_SLEEP_TIMEOUT_MS } = await loadConfig({
        PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS: 'not-a-number'
      });
      expect(KIOSK_SLEEP_TIMEOUT_MS).toBe(600_000);
    });

    it('converts seconds to milliseconds correctly', async () => {
      const { KIOSK_SLEEP_TIMEOUT_MS } = await loadConfig({
        PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS: '30'
      });
      expect(KIOSK_SLEEP_TIMEOUT_MS).toBe(30_000);
    });
  });

  describe('KIOSK_FIXED_QR', () => {
    it('is false when env is unset', async () => {
      const { KIOSK_FIXED_QR } = await loadConfig({});
      expect(KIOSK_FIXED_QR).toBe(false);
    });

    it('is true when PUBLIC_KIOSK_FIXED_QR=true', async () => {
      const { KIOSK_FIXED_QR } = await loadConfig({ PUBLIC_KIOSK_FIXED_QR: 'true' });
      expect(KIOSK_FIXED_QR).toBe(true);
    });

    it('is false when PUBLIC_KIOSK_FIXED_QR=false', async () => {
      const { KIOSK_FIXED_QR } = await loadConfig({ PUBLIC_KIOSK_FIXED_QR: 'false' });
      expect(KIOSK_FIXED_QR).toBe(false);
    });
  });

  describe('INDICATOR_MODE', () => {
    it("defaults to 'permanent' when env is unset", async () => {
      const { INDICATOR_MODE } = await loadConfig({});
      expect(INDICATOR_MODE).toBe('permanent');
    });

    it("is 'touch' when PUBLIC_KIOSK_INDICATOR_MODE=touch", async () => {
      const { INDICATOR_MODE } = await loadConfig({ PUBLIC_KIOSK_INDICATOR_MODE: 'touch' });
      expect(INDICATOR_MODE).toBe('touch');
    });
  });

  describe('timing constants', () => {
    it('exports QR_ROTATION_SECONDS = 20', async () => {
      const { QR_ROTATION_SECONDS } = await loadConfig({});
      expect(QR_ROTATION_SECONDS).toBe(20);
    });

    it('exports SUBTITLE_ROTATION_MS = 3000', async () => {
      const { SUBTITLE_ROTATION_MS } = await loadConfig({});
      expect(SUBTITLE_ROTATION_MS).toBe(3000);
    });

    it('exports QR_FADE_MS = 400', async () => {
      const { QR_FADE_MS } = await loadConfig({});
      expect(QR_FADE_MS).toBe(400);
    });

    it('exports SUBTITLE_FADE_MS = 300', async () => {
      const { SUBTITLE_FADE_MS } = await loadConfig({});
      expect(SUBTITLE_FADE_MS).toBe(300);
    });

    it('exports OFFLINE_RETRY_MS = 5000', async () => {
      const { OFFLINE_RETRY_MS } = await loadConfig({});
      expect(OFFLINE_RETRY_MS).toBe(5000);
    });

    it('exports SLEEP_FADE_MS = 800', async () => {
      const { SLEEP_FADE_MS } = await loadConfig({});
      expect(SLEEP_FADE_MS).toBe(800);
    });

    it('exports INDICATOR_REVEAL_MS = 3000', async () => {
      const { INDICATOR_REVEAL_MS } = await loadConfig({});
      expect(INDICATOR_REVEAL_MS).toBe(3000);
    });
  });
});
