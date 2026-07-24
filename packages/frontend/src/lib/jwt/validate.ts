export interface BasePayload {
  process: string;
  ref: string;
  exp: number;
  iat?: number;
  [key: string]: unknown;
}

export function decodeToken(token: string): BasePayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
    return JSON.parse(payloadJson) as BasePayload;
  } catch {
    return null;
  }
}
