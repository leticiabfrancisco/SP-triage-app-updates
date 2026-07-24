import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockQuery = vi.fn();

vi.mock('../../src/db/db.js', () => ({
  pool: {
    query: mockQuery,
  },
}));

describe('scan.service.ts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it('inserts correct fields for outcome: success', async () => {
    const fakeId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
    mockQuery.mockResolvedValue({ rows: [{ id: fakeId }] });

    const { createScanRecord } = await import('../../src/services/scan.service.js');
    const result = await createScanRecord({
      ref: 'TF-000123',
      process: 'form-scan',
      outcome: 'success',
      blob_url: 'https://example.blob.core.windows.net/dev/TF-000123_123.jpg',
    });

    expect(mockQuery).toHaveBeenCalledOnce();
    const [sql, params] = mockQuery.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('INSERT INTO scans');
    expect(params).toContain('TF-000123');
    expect(params).toContain('form-scan');
    expect(params).toContain('success');
    expect(result).toEqual({ scan_id: fakeId });
  });

  it('inserts failure_reason for outcome: failure', async () => {
    const fakeId = 'b2c3d4e5-f6a7-8901-bcde-f12345678901';
    mockQuery.mockResolvedValue({ rows: [{ id: fakeId }] });

    const { createScanRecord } = await import('../../src/services/scan.service.js');
    await createScanRecord({
      ref: 'TF-000456',
      process: 'form-scan',
      outcome: 'failure',
      failure_reason: 'blur',
    });

    const [sql, params] = mockQuery.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('INSERT INTO scans');
    expect(params).toContain('failure');
    expect(params).toContain('blur');
  });

  it('passes blob_url as null for failure records', async () => {
    const fakeId = 'c3d4e5f6-a7b8-9012-cdef-123456789012';
    mockQuery.mockResolvedValue({ rows: [{ id: fakeId }] });

    const { createScanRecord } = await import('../../src/services/scan.service.js');
    await createScanRecord({
      ref: 'TF-000789',
      process: 'form-scan',
      outcome: 'failure',
      failure_reason: 'skew',
    });

    const [, params] = mockQuery.mock.calls[0] as [string, unknown[]];
    expect(params).toContain(null);
  });
});
