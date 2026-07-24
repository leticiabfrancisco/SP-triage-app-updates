const RTL_CODES = new Set(['ar', 'he', 'fa', 'ur']);

export function isRtl(langCode: string): boolean {
  return RTL_CODES.has(langCode);
}
