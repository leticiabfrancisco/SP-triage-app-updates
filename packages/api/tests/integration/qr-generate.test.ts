import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { generateRoute } from '../../src/routes/qr/generate.js';

const API_KEY = 'test-internal-api-key-value';
let request: ReturnType<typeof supertest>;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
  process.env.INTERNAL_API_KEY = API_KEY;
  process.env.SHOPPER_BASE_URL = 'https://shopper.test.com';

  const app = Fastify();
  await app.register(rateLimit, { global: false });
  await app.register(generateRoute, { prefix: '/api' });
  await app.ready();
  request = supertest(app.server);
});

const futureExp = Math.floor(Date.now() / 1000) + 3600;

describe('POST /api/qr/generate', () => {
  it('200 for valid form-scan payload', async () => {
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', API_KEY)
      .send({ process: 'form-scan', ref: 'TF-001', exp: futureExp });
    expect(res.status).toBe(200);
    expect(res.body.url).toMatch(/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
  });

  it('200 for valid kiosk-verification payload', async () => {
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', API_KEY)
      .send({
        process: 'kiosk-verification',
        ref: 'CLM-999',
        exp: futureExp,
        airport: 'LHR',
        location: 'Terminal 5',
        kiosk_id: 'K-007',
        qr_instance_id: '550e8400-e29b-41d4-a716-446655440000'
      });
    expect(res.status).toBe(200);
    expect(res.body.url).toBeTruthy();
  });

  it('JWT in returned URL round-trips to original payload fields', async () => {
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', API_KEY)
      .send({ process: 'form-scan', ref: 'TF-RT-01', exp: futureExp });
    const url = new URL(res.body.url);
    const token = url.searchParams.get('t') ?? '';
    const [, payloadB64] = token.split('.');
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    expect(payload.process).toBe('form-scan');
    expect(payload.ref).toBe('TF-RT-01');
  });

  it('400 when process field is missing', async () => {
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', API_KEY)
      .send({ ref: 'TF-001', exp: futureExp });
    expect(res.status).toBe(400);
  });

  it('400 when process value is invalid', async () => {
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', API_KEY)
      .send({ process: 'unknown-process', ref: 'TF-001', exp: futureExp });
    expect(res.status).toBe(400);
  });

  it('400 when exp is in the past', async () => {
    const pastExp = Math.floor(Date.now() / 1000) - 10;
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', API_KEY)
      .send({ process: 'form-scan', ref: 'TF-001', exp: pastExp });
    expect(res.status).toBe(400);
  });

  it('400 when ref is missing for form-scan', async () => {
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', API_KEY)
      .send({ process: 'form-scan', exp: futureExp });
    expect(res.status).toBe(400);
  });

  it('400 when kiosk_id is missing for kiosk-verification', async () => {
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', API_KEY)
      .send({
        process: 'kiosk-verification',
        ref: 'CLM-999',
        exp: futureExp,
        airport: 'LHR',
        location: 'Terminal 5',
        qr_instance_id: '550e8400-e29b-41d4-a716-446655440000'
      });
    expect(res.status).toBe(400);
  });

  it('401 when x-api-key header is missing', async () => {
    const res = await request
      .post('/api/qr/generate')
      .send({ process: 'form-scan', ref: 'TF-001', exp: futureExp });
    expect(res.status).toBe(401);
  });

  it('401 when x-api-key header has wrong value', async () => {
    const res = await request
      .post('/api/qr/generate')
      .set('x-api-key', 'wrong-key')
      .send({ process: 'form-scan', ref: 'TF-001', exp: futureExp });
    expect(res.status).toBe(401);
  });
});
