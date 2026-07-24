import { describe, it, expect } from 'vitest';
import { KIOSK_LANGUAGES } from '../../src/lib/kiosk/kioskLanguages.js';

describe('KIOSK_LANGUAGES', () => {
  it('has exactly 10 entries', () => {
    expect(KIOSK_LANGUAGES).toHaveLength(10);
  });

  it('ar entry has dir: rtl', () => {
    const ar = KIOSK_LANGUAGES.find((e) => e.code === 'ar');
    expect(ar).toBeDefined();
    expect(ar!.dir).toBe('rtl');
  });

  it('all other entries have dir: ltr', () => {
    const nonAr = KIOSK_LANGUAGES.filter((e) => e.code !== 'ar');
    for (const entry of nonAr) {
      expect(entry.dir).toBe('ltr');
    }
  });

  it('all entries have a non-empty text string', () => {
    for (const entry of KIOSK_LANGUAGES) {
      expect(typeof entry.text).toBe('string');
      expect(entry.text.length).toBeGreaterThan(0);
    }
  });

  it('order matches LANGUAGES array (en first, ja last)', () => {
    expect(KIOSK_LANGUAGES[0].code).toBe('en');
    expect(KIOSK_LANGUAGES[KIOSK_LANGUAGES.length - 1].code).toBe('ja');
  });

  it('all 10 entries have a non-empty touchToStart string', () => {
    expect(KIOSK_LANGUAGES).toHaveLength(10);
    for (const entry of KIOSK_LANGUAGES) {
      expect(typeof entry.touchToStart).toBe('string');
      expect(entry.touchToStart.length).toBeGreaterThan(0);
    }
  });

  it('Arabic entry has dir: rtl and non-empty touchToStart', () => {
    const ar = KIOSK_LANGUAGES.find((e) => e.code === 'ar');
    expect(ar).toBeDefined();
    expect(ar!.dir).toBe('rtl');
    expect(typeof ar!.touchToStart).toBe('string');
    expect(ar!.touchToStart.length).toBeGreaterThan(0);
  });
});
