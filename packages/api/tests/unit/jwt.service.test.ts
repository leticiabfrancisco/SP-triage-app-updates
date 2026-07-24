import { describe, it, expect, beforeAll } from 'vitest';
import { signToken, verifyToken } from '../../src/services/jwt.service.js';
import type { QrPayload } from '../../src/types/payload.js';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
});

const basePayload = {
  process: 'form-scan' as const,
  ref: 'TF-000123',
  exp: Math.floor(Date.now() / 1000) + 3600
};

describe('signToken', () => {
  it('returns a three-part JWT string', () => {
    const token = signToken(basePayload);
    const parts = token.split('.');
    expect(parts).toHaveLength(3);
  });

  it('payload is not human-readable (base64 encoded)', () => {
    const token = signToken(basePayload);
    expect(token).not.toContain('form-scan');
    expect(token).not.toContain('TF-000123');
  });
});

describe('verifyToken', () => {
  it('returns correct payload for a valid token', () => {
    const token = signToken(basePayload);
    const payload = verifyToken(token) as QrPayload;
    expect(payload.process).toBe('form-scan');
    expect(payload.ref).toBe('TF-000123');
  });

  it('throws TokenExpiredError for an expired token', async () => {
    const expired = { ...basePayload, exp: Math.floor(Date.now() / 1000) - 10 };
    const token = signToken(expired);
    expect(() => verifyToken(token)).toThrow('jwt expired');
  });

  it('throws JsonWebTokenError for a tampered token', () => {
    const token = signToken(basePayload);
    const tampered = token.slice(0, -4) + 'XXXX';
    expect(() => verifyToken(tampered)).toThrow();
  });

  it('throws for an empty string', () => {
    expect(() => verifyToken('')).toThrow();
  });
});
