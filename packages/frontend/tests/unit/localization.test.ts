import { describe, it, expect } from 'vitest';
import { applyScannerLocalization } from '$lib/scanbot/localization';

const REQUIRED_KEYS = [
  'cameraTopBarTitle',
  'cameraUserGuidanceNoDocumentFound',
  'cameraUserGuidanceTooDark',
  'cameraUserGuidanceTooSmall',
  'cameraUserGuidanceTooBig',
  'cameraUserGuidanceOkTooUnsharp',
  'cameraUserGuidanceOkBadAngles',
] as const;

const ALL_LANGUAGES = ['en', 'ar', 'zh-Hans', 'zh-Hant', 'ko', 'pt', 'es', 'hi', 'fr', 'ja'];

function makeConfig() {
  return { localization: {} as Record<string, string> };
}

describe('localization.ts — applyScannerLocalization()', () => {
  it('sets correct English strings for lang="en"', () => {
    const config = makeConfig();
    applyScannerLocalization(config as never, 'en');
    expect(config.localization.cameraTopBarTitle).toBeTruthy();
    expect(typeof config.localization.cameraTopBarTitle).toBe('string');
  });

  it('sets Arabic strings for lang="ar"', () => {
    const config = makeConfig();
    applyScannerLocalization(config as never, 'ar');
    expect(config.localization.cameraTopBarTitle).toBeTruthy();
  });

  it('unknown language falls back to English', () => {
    const enConfig = makeConfig();
    applyScannerLocalization(enConfig as never, 'en');

    const xxConfig = makeConfig();
    applyScannerLocalization(xxConfig as never, 'xx');

    expect(xxConfig.localization.cameraTopBarTitle).toBe(enConfig.localization.cameraTopBarTitle);
  });

  it('all 10 languages have all 7 required string keys with no missing keys', () => {
    for (const lang of ALL_LANGUAGES) {
      const config = makeConfig();
      applyScannerLocalization(config as never, lang);
      for (const key of REQUIRED_KEYS) {
        expect(
          config.localization[key],
          `Missing: lang="${lang}" key="${key}"`
        ).toBeTruthy();
      }
    }
  });
});
