import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { sessionExchangeRoute } from '../../src/routes/session/exchange.js';
import { signToken } from '../../src/services/jwt.service.js';

const API_KEY = 'test-internal-api-key-value';
let request: ReturnType<typeof supertest>;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
  process.env.INTERNAL_API_KEY = API_KEY;
  process.env.SESSION_EXTEND_SECONDS = '7200';

  const app = Fastify();
  await app.register(rateLimit, { global: false });
  await app.register(sessionExchangeRoute, { prefix: '/api' });
  await app.ready();
  request = supertest(app.server);
});

const now = () => Math.floor(Date.now() / 1000);

function decode(token: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
}

describe('POST /api/session/exchange', () => {
  it('200 + reissued token for a valid, non-expired kiosk-verification token', async () => {
    const token = signToken({
      process: 'kiosk-verification',
      ref: 'K-1',
      exp: now() + 5,
      airport: 'LHR',
      location: 'T5',
      kiosk_id: 'K-007',
      qr_instance_id: 'q-1'
    });
    const res = await request.post('/api/session/exchange').set('x-api-key', API_KEY).send({ token });
    expect(res.status).toBe(200);
    const decoded = decode(res.body.token);
    expect(decoded).toMatchObject({
      ref: 'K-1',
      airport: 'LHR',
      location: 'T5',
      kiosk_id: 'K-007',
      qr_instance_id: 'q-1'
    });
    expect(decoded.exp as number).toBeGreaterThanOrEqual(now() + 7200 - 1);
  });

  it('200 + unchanged exp for a valid form-scan token with far-future expiry', async () => {
    const farFuture = now() + 100000;
    const token = signToken({ process: 'form-scan', ref: 'TF-1', exp: farFuture });
    const res = await request.post('/api/session/exchange').set('x-api-key', API_KEY).send({ token });
    expect(res.status).toBe(200);
    expect(decode(res.body.token).exp).toBe(farFuture);
  });

  it('400 when token is missing from the body', async () => {
    const res = await request.post('/api/session/exchange').set('x-api-key', API_KEY).send({});
    expect(res.status).toBe(400);
  });

  it('401 { error: "expired" } for an expired token', async () => {
    const token = signToken({ process: 'form-scan', ref: 'TF-2', exp: now() - 10 });
    const res = await request.post('/api/session/exchange').set('x-api-key', API_KEY).send({ token });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'expired' });
  });

  it('401 { error: "invalid" } for a tampered token', async () => {
    const token = signToken({ process: 'form-scan', ref: 'TF-3', exp: now() + 3600 });
    const tampered = token.slice(0, -4) + 'XXXX';
    const res = await request.post('/api/session/exchange').set('x-api-key', API_KEY).send({ token: tampered });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'invalid' });
  });

  it('401 { error: "Unauthorized" } when x-api-key header is missing or wrong', async () => {
    const token = signToken({ process: 'form-scan', ref: 'TF-4', exp: now() + 3600 });

    const missing = await request.post('/api/session/exchange').send({ token });
    expect(missing.status).toBe(401);
    expect(missing.body).toEqual({ error: 'Unauthorized' });

    const wrong = await request.post('/api/session/exchange').set('x-api-key', 'wrong-key').send({ token });
    expect(wrong.status).toBe(401);
  });

  it('429 when the rate limit is exceeded', async () => {
    const token = signToken({ process: 'form-scan', ref: 'TF-5', exp: now() + 3600 });
    let lastStatus = 200;
    for (let i = 0; i < 301; i++) {
      const res = await request.post('/api/session/exchange').set('x-api-key', API_KEY).send({ token });
      lastStatus = res.status;
      if (lastStatus === 429) break;
    }
    expect(lastStatus).toBe(429);
  });
});
