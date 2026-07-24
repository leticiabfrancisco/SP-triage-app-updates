import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import supertest from 'supertest';
import Fastify from 'fastify';

const API_KEY = 'test-internal-api-key-value';

const mockQuery = vi.fn().mockResolvedValue({ rows: [] });
vi.mock('../../src/db/db.js', () => ({
  pool: { query: mockQuery }
}));

let request: ReturnType<typeof supertest>;

beforeAll(async () => {
  process.env.INTERNAL_API_KEY = API_KEY;

  const app = Fastify();
  const { presenceRoute } = await import('../../src/routes/presence/record.js');
  await app.register(presenceRoute, { prefix: '/api' });
  await app.ready();
  request = supertest(app.server);
});

beforeEach(() => {
  mockQuery.mockClear();
  mockQuery.mockResolvedValue({ rows: [] });
});

const VALID_BODY = {
  airport: 'LHR',
  kiosk_id: 'K-007',
  location: 'Terminal 5 Departure Hall',
  qr_instance_id: '550e8400-e29b-41d4-a716-446655440000'
};

describe('POST /api/presence/record', () => {
  it('201 with valid key and full body', async () => {
    const res = await request
      .post('/api/presence/record')
      .set('x-api-key', API_KEY)
      .send(VALID_BODY);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ recorded: true });
  });

  it('401 without x-api-key header', async () => {
    const res = await request.post('/api/presence/record').send(VALID_BODY);
    expect(res.status).toBe(401);
  });

  it('401 with wrong x-api-key value', async () => {
    const res = await request
      .post('/api/presence/record')
      .set('x-api-key', 'wrong-key')
      .send(VALID_BODY);
    expect(res.status).toBe(401);
  });

  it('400 when airport is missing', async () => {
    const { airport, ...rest } = VALID_BODY;
    const res = await request.post('/api/presence/record').set('x-api-key', API_KEY).send(rest);
    expect(res.status).toBe(400);
  });

  it('400 when kiosk_id is missing', async () => {
    const { kiosk_id, ...rest } = VALID_BODY;
    const res = await request.post('/api/presence/record').set('x-api-key', API_KEY).send(rest);
    expect(res.status).toBe(400);
  });

  it('400 when location is missing', async () => {
    const { location, ...rest } = VALID_BODY;
    const res = await request.post('/api/presence/record').set('x-api-key', API_KEY).send(rest);
    expect(res.status).toBe(400);
  });

  it('400 when qr_instance_id is missing', async () => {
    const { qr_instance_id, ...rest } = VALID_BODY;
    const res = await request.post('/api/presence/record').set('x-api-key', API_KEY).send(rest);
    expect(res.status).toBe(400);
  });

  it('successful call inserts exactly 1 DB row', async () => {
    await request.post('/api/presence/record').set('x-api-key', API_KEY).send(VALID_BODY);
    expect(mockQuery).toHaveBeenCalledOnce();
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO proof_of_presence'),
      expect.arrayContaining(['LHR', 'K-007'])
    );
  });

  it('two calls with same qr_instance_id insert 2 rows (no deduplication)', async () => {
    await request.post('/api/presence/record').set('x-api-key', API_KEY).send(VALID_BODY);
    await request.post('/api/presence/record').set('x-api-key', API_KEY).send(VALID_BODY);
    expect(mockQuery).toHaveBeenCalledTimes(2);
  });
});
