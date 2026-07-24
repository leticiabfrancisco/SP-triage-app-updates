// Timing constants
export const QR_ROTATION_SECONDS = 20;
export const SUBTITLE_ROTATION_MS = 3000;
export const QR_FADE_MS = 400;
export const SUBTITLE_FADE_MS = 300;
export const OFFLINE_RETRY_MS = 5000;
export const SLEEP_FADE_MS = 800;
export const INDICATOR_REVEAL_MS = 3000;

// Sleep timeout: 0 = disabled; NaN input falls back to 600 s
const rawSleep = parseInt(import.meta.env.PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS ?? '', 10);
export const KIOSK_SLEEP_TIMEOUT_MS = Number.isNaN(rawSleep) ? 600_000 : rawSleep * 1_000;

// FOR TESTING ONLY — never true in production
export const KIOSK_FIXED_QR = import.meta.env.PUBLIC_KIOSK_FIXED_QR === 'true';

export const INDICATOR_MODE: 'permanent' | 'touch' =
  import.meta.env.PUBLIC_KIOSK_INDICATOR_MODE === 'touch' ? 'touch' : 'permanent';
