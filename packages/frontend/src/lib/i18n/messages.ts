export type MessageKey =
  | 'success.title'
  | 'success.next_steps'
  | 'success.cta'
  | 'error.title'
  | 'error.retry'
  | 'error.permission'
  | 'error.unsupported'
  | 'error.no-camera'
  | 'error.license'
  | 'error.unknown'
  | 'error.upload'
  | 'error.engine-error'
  | 'upload.loading'
  | 'already_scanned.title'
  | 'already_scanned.message'
  | 'instructions.tip1'
  | 'instructions.tip2'
  | 'instructions.tip3'
  | 'instructions.start'
  | 'kiosk.success.heading'
  | 'kiosk.success.body'
  | 'kiosk.success.cta';

export type Messages = Record<MessageKey, string>;
export type TranslationMap = Record<string, Messages>;

const en: Messages = {
  'success.title': 'Form scanned successfully',
  'success.next_steps': 'Open the Planet shopper portal to complete your tax refund.',
  'success.cta': 'Open Shopper Portal',
  'error.title': 'Something went wrong',
  'error.retry': 'Try again',
  'error.permission':
    'Camera access is needed to scan your form. Please enable it in your browser settings.',
  'error.unsupported':
    "Your browser doesn't support camera scanning. Please try opening this page in Safari.",
  'error.no-camera': 'No camera was found on your device.',
  'error.license': 'Scanning is temporarily unavailable. Please try again later.',
  'error.unknown': 'We were unable to start the scanner. Please try again.',
  'error.upload': 'We were unable to upload your scan. Please try again.',
  'error.engine-error': 'Scanning is currently unavailable. Please try again later.',
  'upload.loading': 'Uploading\u2026',
  'already_scanned.title': 'Form already scanned',
  'already_scanned.message': 'This form has already been scanned successfully.',
  'instructions.tip1': 'Lay your tax-free form flat on a well-lit surface.',
  'instructions.tip2': 'Make sure all four corners of the form are visible.',
  'instructions.tip3': 'Hold the device steady directly above the form.',
  'instructions.start': 'Start scanning',
  'kiosk.success.heading': "You're all set",
  'kiosk.success.body':
    'Open the Planet shopper portal to track your refund, add your card details, and check your refund status.',
  'kiosk.success.cta': 'Open Shopper Portal',
};

// TODO: professional translation
const placeholder = (base: Messages): Messages =>
  Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v])) as Messages;

export const translations: TranslationMap = {
  en,
  ar: placeholder(en),
  'zh-Hans': placeholder(en),
  'zh-Hant': placeholder(en),
  ko: placeholder(en),
  pt: placeholder(en),
  es: placeholder(en),
  hi: placeholder(en),
  fr: placeholder(en),
  ja: placeholder(en),
};

export function t(lang: string, key: MessageKey): string {
  return translations[lang]?.[key] ?? translations['en'][key];
}
