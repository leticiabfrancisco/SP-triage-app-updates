import { describe, it, expect, beforeAll, vi } from 'vitest';
import { signToken } from '../../src/services/jwt.service.js';
import { exchangeToken } from '../../src/services/session.service.js';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
  process.env.SESSION_EXTEND_SECONDS = '7200';
});

const now = () => Math.floor(Date.now() / 1000);

function decode(token: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
}

describe('exchangeToken', () => {
  it('extends exp to now + SESSION_EXTEND_SECONDS for a soon-expiring (kiosk-like) token', () => {
    const token = signToken({
      process: 'kiosk-verification',
      ref: 'K-1',
      exp: now() + 5,
      airport: 'LHR',
      location: 'T5',
      kiosk_id: 'K-007',
      qr_instance_id: 'q-1'
    });
    const result = exchangeToken(token);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(decode(result.token).exp).toBeGreaterThanOrEqual(now() + 7200 - 1);
    }
  });

  it('preserves all other payload fields verbatim', () => {
    const token = signToken({
      process: 'kiosk-verification',
      ref: 'K-1',
      exp: now() + 5,
      airport: 'LHR',
      location: 'T5',
      kiosk_id: 'K-007',
      qr_instance_id: 'q-1'
    });
    const result = exchangeToken(token);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(decode(result.token)).toMatchObject({
        process: 'kiosk-verification',
        ref: 'K-1',
        airport: 'LHR',
        location: 'T5',
        kiosk_id: 'K-007',
        qr_instance_id: 'q-1'
      });
    }
  });

  it('leaves exp unchanged for a token whose original exp already exceeds now + SESSION_EXTEND_SECONDS (form-scan-like)', () => {
    const farFuture = now() + 100000;
    const token = signToken({ process: 'form-scan', ref: 'TF-1', exp: farFuture });
    const result = exchangeToken(token);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(decode(result.token).exp).toBe(farFuture);
    }
  });

  it('reads SESSION_EXTEND_SECONDS from process.env, defaulting to 7200 when unset', async () => {
    delete process.env.SESSION_EXTEND_SECONDS;
    vi.resetModules();
    const { exchangeToken: exchangeWithDefault } = await import('../../src/services/session.service.js');
    const token = signToken({ process: 'form-scan', ref: 'TF-2', exp: now() + 5 });
    const result = exchangeWithDefault(token);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(decode(result.token).exp).toBeGreaterThanOrEqual(now() + 7200 - 1);
    }
    process.env.SESSION_EXTEND_SECONDS = '7200';
  });

  it('classifies an expired-but-validly-signed token as { ok: false, reason: "expired" }', () => {
    const expiredToken = signToken({ process: 'form-scan', ref: 'TF-3', exp: now() - 10 });
    expect(exchangeToken(expiredToken)).toEqual({ ok: false, reason: 'expired' });
  });

  it('classifies a tampered/malformed token as { ok: false, reason: "invalid" }', () => {
    const token = signToken({ process: 'form-scan', ref: 'TF-4', exp: now() + 3600 });
    const tampered = token.slice(0, -4) + 'XXXX';
    expect(exchangeToken(tampered)).toEqual({ ok: false, reason: 'invalid' });
  });
});
