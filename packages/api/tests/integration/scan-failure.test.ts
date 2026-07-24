import { describe, it, expect, vi, beforeAll } from 'vitest';
import supertest from 'supertest';
import Fastify from 'fastify';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
const REF = 'TF-000456';

const mockQuery = vi.fn().mockResolvedValue({
  rows: [{ id: 'b2c3d4e5-f6a7-8901-bcde-f12345678901' }],
});
vi.mock('../../src/db/db.js', () => ({
  pool: { query: mockQuery },
}));

function makeToken(payload: object = { ref: REF, process: 'form-scan' }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
}

let request: ReturnType<typeof supertest>;

beforeAll(async () => {
  process.env.JWT_SECRET = JWT_SECRET;

  const app = Fastify();
  const { failureRoute } = await import('../../src/routes/scan/failure.js');
  await app.register(failureRoute, { prefix: '/api' });
  await app.ready();
  request = supertest(app.server);
});

describe('POST /api/scan/failure', () => {
  it('(1) valid JWT + valid payload → 200 with scan_id', async () => {
    const token = makeToken();
    const res = await request
      .post('/api/scan/failure')
      .set('Authorization', `Bearer ${token}`)
      .send({ ref: REF, process: 'form-scan', failure_reason: 'blur' });
    expect(res.status).toBe(200);
    expect(res.body.scan_id).toBeTruthy();
  });

  it('(2) creates scans record with outcome: failure and correct failure_reason', async () => {
    mockQuery.mockClear();
    const token = makeToken();
    await request
      .post('/api/scan/failure')
      .set('Authorization', `Bearer ${token}`)
      .send({ ref: REF, process: 'form-scan', failure_reason: 'skew' });
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO scans'),
      expect.arrayContaining(['failure', 'skew'])
    );
  });

  it('(3) missing / invalid JWT → 401', async () => {
    const res = await request
      .post('/api/scan/failure')
      .set('Authorization', 'Bearer bad.token.here')
      .send({ ref: REF, process: 'form-scan', failure_reason: 'blur' });
    expect(res.status).toBe(401);
  });

  it('(4) invalid failure_reason → 400', async () => {
    const token = makeToken();
    const res = await request
      .post('/api/scan/failure')
      .set('Authorization', `Bearer ${token}`)
      .send({ ref: REF, process: 'form-scan', failure_reason: 'invalid_reason' });
    expect(res.status).toBe(400);
  });
});
