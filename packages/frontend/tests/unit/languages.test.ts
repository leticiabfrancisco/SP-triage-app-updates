import { describe, it, expect } from 'vitest';
import { LANGUAGES, VALID_PROCESSES } from '../../src/lib/i18n/languages.js';

describe('LANGUAGES', () => {
  it('contains exactly 10 entries', () => {
    expect(LANGUAGES).toHaveLength(10);
  });

  it('has exactly 8 languages with initial: true', () => {
    expect(LANGUAGES.filter(l => l.initial)).toHaveLength(8);
  });

  it('has exactly 1 language with dir: rtl (Arabic, code ar)', () => {
    const rtlLangs = LANGUAGES.filter(l => l.dir === 'rtl');
    expect(rtlLangs).toHaveLength(1);
    expect(rtlLangs[0].code).toBe('ar');
  });

  it('has all unique language codes', () => {
    const codes = LANGUAGES.map(l => l.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('has no empty labels', () => {
    LANGUAGES.forEach(l => {
      expect(l.label.trim()).not.toBe('');
    });
  });
});

describe('VALID_PROCESSES', () => {
  it('contains exactly form-scan and kiosk-verification', () => {
    expect([...VALID_PROCESSES]).toEqual(['form-scan', 'kiosk-verification']);
  });
});
