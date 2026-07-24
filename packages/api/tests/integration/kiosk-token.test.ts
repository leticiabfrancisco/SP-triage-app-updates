import { describe, it, expect, beforeAll } from 'vitest';
import supertest from 'supertest';
import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import jwt from 'jsonwebtoken';
import { kioskTokenRoute } from '../../src/routes/kiosk/token.js';

let request: ReturnType<typeof supertest>;
const JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';

beforeAll(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.SHOPPER_BASE_URL = 'https://shopper.test.com';
  process.env.KIOSK_ROTATION_SECONDS = '20';

  const app = Fastify();
  await app.register(rateLimit, { global: false });
  await app.register(kioskTokenRoute, { prefix: '/api' });
  await app.ready();
  request = supertest(app.server);
});

describe('GET /api/kiosk/token', () => {
  it('200 with url and expiresIn for valid params', async () => {
    const res = await request.get('/api/kiosk/token?airport=LHR&location=T5&kiosk_id=K-007');
    expect(res.status).toBe(200);
    expect(res.body.url).toMatch(/^https:\/\/shopper\.test\.com\?t=/);
    expect(res.body.expiresIn).toBe(20);
  });

  it('400 when airport is missing', async () => {
    const res = await request.get('/api/kiosk/token?location=T5&kiosk_id=K-007');
    expect(res.status).toBe(400);
  });

  it('400 when location is missing', async () => {
    const res = await request.get('/api/kiosk/token?airport=LHR&kiosk_id=K-007');
    expect(res.status).toBe(400);
  });

  it('400 when kiosk_id is empty string', async () => {
    const res = await request.get('/api/kiosk/token?airport=LHR&location=T5&kiosk_id=');
    expect(res.status).toBe(400);
  });

  it('two rapid calls return different qr_instance_id values', async () => {
    const res1 = await request.get('/api/kiosk/token?airport=LHR&location=T5&kiosk_id=K-007');
    const res2 = await request.get('/api/kiosk/token?airport=LHR&location=T5&kiosk_id=K-007');

    const url1 = new URL(res1.body.url);
    const token1 = url1.searchParams.get('t') ?? '';
    const payload1 = jwt.decode(token1) as Record<string, unknown>;

    const url2 = new URL(res2.body.url);
    const token2 = url2.searchParams.get('t') ?? '';
    const payload2 = jwt.decode(token2) as Record<string, unknown>;

    expect(payload1.qr_instance_id).toBeTruthy();
    expect(payload2.qr_instance_id).toBeTruthy();
    expect(payload1.qr_instance_id).not.toBe(payload2.qr_instance_id);
  });
});
