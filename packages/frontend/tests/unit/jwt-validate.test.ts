import { describe, it, expect } from 'vitest';
import { decodeToken } from '../../src/lib/jwt/validate.js';

// A real HS256 JWT with payload { process: 'form-scan', ref: 'TF-TEST' }
// Signature is irrelevant — decodeToken does NOT verify
const VALID_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9' +
  '.eyJwcm9jZXNzIjoiZm9ybS1zY2FuIiwicmVmIjoiVEYtVEVTVCIsImV4cCI6OTk5OTk5OTk5OX0' +
  '.fake-signature-not-verified';

describe('decodeToken', () => {
  it('decodes a valid JWT and returns the payload', () => {
    const payload = decodeToken(VALID_JWT);
    expect(payload).not.toBeNull();
    expect(payload?.process).toBe('form-scan');
    expect(payload?.ref).toBe('TF-TEST');
  });

  it('returns null for a malformed string (not three parts)', () => {
    expect(decodeToken('not.a.jwt.with.too.many.parts')).toBeNull();
    expect(decodeToken('onlyone')).toBeNull();
    expect(decodeToken('')).toBeNull();
  });

  it('returns null when the payload part is not valid base64', () => {
    expect(decodeToken('header.!!!invalid!!!.sig')).toBeNull();
  });

  it('does not throw even if the signature is wrong (no verification)', () => {
    expect(() => decodeToken(VALID_JWT)).not.toThrow();
  });
});
