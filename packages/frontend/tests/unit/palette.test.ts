import { describe, it, expect } from 'vitest';
import { applyPlanetPalette } from '$lib/scanbot/palette';

const PALETTE_KEYS = [
  'sbColorPrimary',
  'sbColorOnPrimary',
  'sbColorSecondary',
  'sbColorOnSecondary',
  'sbColorBackground',
  'sbColorOnBackground',
  'sbColorSurface',
  'sbColorOnSurface',
  'sbColorOutline',
  'sbColorOnOutline',
  'sbColorSurfaceHigh',
  'sbColorOnSurfaceHigh',
  'sbColorSurfaceLow',
  'sbColorOnSurfaceLow',
  'sbColorModalOverlay',
  'sbColorOnModalOverlay',
] as const;

describe('palette.ts — applyPlanetPalette()', () => {
  it('sets sbColorPrimary to #000000', () => {
    const config = { palette: {} as Record<string, string> };
    applyPlanetPalette(config as never);
    expect(config.palette.sbColorPrimary).toBe('#000000');
  });

  it('sets sbColorOnPrimary to #FFFFFF', () => {
    const config = { palette: {} as Record<string, string> };
    applyPlanetPalette(config as never);
    expect(config.palette.sbColorOnPrimary).toBe('#FFFFFF');
  });

  it('sets all 16 palette properties with no missing keys', () => {
    const config = { palette: {} as Record<string, string> };
    applyPlanetPalette(config as never);
    for (const key of PALETTE_KEYS) {
      expect(config.palette[key], `Missing palette key: "${key}"`).toBeDefined();
      expect(config.palette[key].length).toBeGreaterThan(0);
    }
  });
});
