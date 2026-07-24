import { describe, it, expect } from 'vitest';
import { t, translations, type MessageKey } from '$lib/i18n/messages';

const ALL_LANGUAGES = ['en', 'ar', 'zh-Hans', 'zh-Hant', 'ko', 'pt', 'es', 'hi', 'fr', 'ja'];

const ALL_KEYS: MessageKey[] = [
  'success.title',
  'success.next_steps',
  'success.cta',
  'error.title',
  'error.retry',
  'error.permission',
  'error.unsupported',
  'error.no-camera',
  'error.license',
  'error.unknown',
  'error.upload',
  'error.engine-error',
  'upload.loading',
  'already_scanned.title',
  'already_scanned.message',
  'instructions.tip1',
  'instructions.tip2',
  'instructions.tip3',
  'instructions.start',
];

describe('messages.ts', () => {
  it('t("en", "success.title") returns correct English string', () => {
    expect(t('en', 'success.title')).toBe('Form scanned successfully');
  });

  it('t("en", "error.permission") returns camera-permission message', () => {
    const msg = t('en', 'error.permission');
    expect(msg).toContain('Camera access');
  });

  it('t("xx", "success.title") falls back to English', () => {
    expect(t('xx', 'success.title')).toBe(t('en', 'success.title'));
  });

  it('all 19 MessageKey values are defined for English', () => {
    for (const key of ALL_KEYS) {
      expect(
        translations['en']?.[key],
        `Missing English key: "${key}"`
      ).toBeDefined();
    }
  });

  it('has entries for all 10 languages for all 19 MessageKey values', () => {
    for (const lang of ALL_LANGUAGES) {
      for (const key of ALL_KEYS) {
        expect(
          translations[lang]?.[key],
          `Missing: lang="${lang}" key="${key}"`
        ).toBeDefined();
      }
    }
  });
});

describe('messages.ts — kiosk.success.* keys (US2)', () => {
  it("t('en', 'kiosk.success.heading') returns \"You're all set\"", () => {
    expect(t('en', 'kiosk.success.heading')).toBe("You're all set");
  });

  it("t('en', 'kiosk.success.body') returns the full body string", () => {
    expect(t('en', 'kiosk.success.body')).toBe(
      'Open the Planet shopper portal to track your refund, add your card details, and check your refund status.'
    );
  });

  it("t('en', 'kiosk.success.cta') returns \"Open Shopper Portal\"", () => {
    expect(t('en', 'kiosk.success.cta')).toBe('Open Shopper Portal');
  });

  it('all 3 kiosk.success keys are non-empty for all 10 language codes', () => {
    const KIOSK_KEYS: MessageKey[] = ['kiosk.success.heading', 'kiosk.success.body', 'kiosk.success.cta'];
    for (const lang of ALL_LANGUAGES) {
      for (const key of KIOSK_KEYS) {
        expect(translations[lang]?.[key], `Missing: lang="${lang}" key="${key}"`).toBeTruthy();
      }
    }
  });
});
