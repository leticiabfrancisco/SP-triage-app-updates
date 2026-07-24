import { describe, it, expect } from 'vitest';
import { isRtl } from '../../src/lib/i18n/rtl.js';

describe('isRtl', () => {
  it('returns true for Arabic (ar)', () => {
    expect(isRtl('ar')).toBe(true);
  });

  it('returns false for English (en)', () => {
    expect(isRtl('en')).toBe(false);
  });

  it('returns false for Chinese Simplified (zh-Hans)', () => {
    expect(isRtl('zh-Hans')).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(isRtl('')).toBe(false);
  });

  it('returns true for Hebrew (he)', () => {
    expect(isRtl('he')).toBe(true);
  });

  it('returns true for Persian (fa)', () => {
    expect(isRtl('fa')).toBe(true);
  });

  it('returns true for Urdu (ur)', () => {
    expect(isRtl('ur')).toBe(true);
  });
});
