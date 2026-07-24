import { describe, it, expect, vi, beforeAll } from 'vitest';
import supertest from 'supertest';
import Fastify from 'fastify';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
const REF = 'TF-000123';

// Mock Azure storage-blob
const mockUpload = vi.fn().mockResolvedValue({});
const blobUrl = 'https://devstoreaccount1.blob.core.windows.net/test/TF-000123_123.jpg';
const mockGetBlockBlobClient = vi.fn().mockReturnValue({
  upload: mockUpload,
  url: blobUrl,
});
const mockGetContainerClient = vi.fn().mockReturnValue({
  getBlockBlobClient: mockGetBlockBlobClient,
});
vi.mock('@azure/storage-blob', () => ({
  BlobServiceClient: {
    fromConnectionString: vi.fn().mockReturnValue({
      getContainerClient: mockGetContainerClient,
    }),
  },
}));

// Mock pg pool
const mockQuery = vi.fn().mockResolvedValue({
  rows: [{ id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' }],
});
vi.mock('../../src/db/db.js', () => ({
  pool: { query: mockQuery },
}));

function makeToken(payload: object = { ref: REF, process: 'form-scan' }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
}

const VALID_IMAGE = Buffer.from('fake-jpeg-data').toString('base64');

let request: ReturnType<typeof supertest>;

beforeAll(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
  process.env.AZURE_BLOB_CONTAINER = 'test';

  const app = Fastify({ bodyLimit: 8 * 1024 * 1024 });
  const { uploadRoute } = await import('../../src/routes/scan/upload.js');
  await app.register(uploadRoute, { prefix: '/api' });
  await app.ready();
  request = supertest(app.server);
});

describe('POST /api/scan/upload', () => {
  it('(1) valid JWT + base64 image → 200 with blob_url and scan_id', async () => {
    const token = makeToken();
    const res = await request
      .post('/api/scan/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(res.status).toBe(200);
    expect(res.body.blob_url).toBeTruthy();
    expect(res.body.scan_id).toBeTruthy();
  });

  it('(2) missing image field → 400', async () => {
    const token = makeToken();
    const res = await request
      .post('/api/scan/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ ref: REF, process: 'form-scan' });
    expect(res.status).toBe(400);
  });

  it('(3) missing Authorization header → 401', async () => {
    const res = await request
      .post('/api/scan/upload')
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(res.status).toBe(401);
  });

  it('(4) invalid JWT signature → 401', async () => {
    const res = await request
      .post('/api/scan/upload')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(res.status).toBe(401);
  });

  it('(5) ref in body ≠ ref in JWT → 401', async () => {
    const token = makeToken({ ref: 'TF-DIFFERENT', process: 'form-scan' });
    const res = await request
      .post('/api/scan/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(res.status).toBe(401);
  });

  it('(6) body > 8 MB → 413', async () => {
    const token = makeToken();
    const hugeImage = 'A'.repeat(9 * 1024 * 1024);
    try {
      const res = await request
        .post('/api/scan/upload')
        .set('Authorization', `Bearer ${token}`)
        .send({ image: hugeImage, ref: REF, process: 'form-scan' });
      expect(res.status).toBe(413);
    } catch (err: unknown) {
      // Fastify closes the TCP connection when bodyLimit is exceeded — ECONNRESET is expected
      expect((err as NodeJS.ErrnoException).code).toBe('ECONNRESET');
    }
  });

  it('(7) successful upload creates scans record with outcome: success', async () => {
    const token = makeToken();
    await request
      .post('/api/scan/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO scans'),
      expect.arrayContaining(['success'])
    );
  });

  it('(8) successful upload stores blob with {ref}_{timestamp}.jpg naming', async () => {
    const token = makeToken();
    await request
      .post('/api/scan/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(mockGetBlockBlobClient).toHaveBeenCalledWith(
      expect.stringMatching(/^TF-000123_\d+\.jpg$/)
    );
  });

  // T030: ref mismatch → 401 (not 403)
  it('(9) body ref does not match JWT ref → 401', async () => {
    const token = makeToken({ ref: 'TF-DIFFERENT', process: 'form-scan' });
    const res = await request
      .post('/api/scan/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(res.status).toBe(401);
  });

  // T024: blob upload failure → records outcome: 'failure' in scans
  it('(10) blob upload failure records outcome: failure in scans before returning 500', async () => {
    mockUpload.mockRejectedValueOnce(new Error('Azure unavailable'));
    mockQuery.mockClear();
    const token = makeToken();
    const res = await request
      .post('/api/scan/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(res.status).toBe(500);
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO scans'),
      expect.arrayContaining(['failure', 'upload_error'])
    );
  });

  // T024: DB write failure after successful blob upload still returns 200
  it('(11) DB write failure after successful blob upload still returns 200', async () => {
    mockQuery.mockRejectedValueOnce(new Error('DB connection lost'));
    const token = makeToken();
    const res = await request
      .post('/api/scan/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ image: VALID_IMAGE, ref: REF, process: 'form-scan' });
    expect(res.status).toBe(200);
  });
});
