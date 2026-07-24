import { signToken, verifyToken, classifyTokenError } from './jwt.service.js';
import type { QrPayload } from '../types/payload.js';

const SESSION_EXTEND_SECONDS = Number(process.env.SESSION_EXTEND_SECONDS ?? 7200);

export type ExchangeOutcome = { ok: true; token: string } | { ok: false; reason: 'expired' | 'invalid' };

// Extend-only exchange: never shortens a credential's validity (FR-002). See
// research.md Decision 2 — Math.max means process-type branching is never needed (FR-003).
export function exchangeToken(token: string): ExchangeOutcome {
  let payload: QrPayload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    const reason = classifyTokenError(err);
    console.warn({ component: 'session-exchange', outcome: 'rejected', reason });
    return { ok: false, reason };
  }

  const now = Math.floor(Date.now() / 1000);
  const newExp = Math.max(payload.exp, now + SESSION_EXTEND_SECONDS);
  const newToken = signToken({ ...payload, exp: newExp } as QrPayload);

  console.info({ component: 'session-exchange', outcome: 'extended' });
  return { ok: true, token: newToken };
}
