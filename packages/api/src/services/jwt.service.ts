import jwt from 'jsonwebtoken';
import type { QrPayload } from '../types/payload.js';

function getSecret(): string {
  return process.env.JWT_SECRET ?? '';
}

export function signToken(payload: QrPayload): string {
  return jwt.sign(payload, getSecret(), { algorithm: 'HS256' });
}

export function verifyToken(token: string): QrPayload {
  return jwt.verify(token, getSecret()) as QrPayload;
}

export function classifyTokenError(err: unknown): 'expired' | 'invalid' {
  return err instanceof jwt.TokenExpiredError ? 'expired' : 'invalid';
}
