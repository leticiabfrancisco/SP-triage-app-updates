import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockQuery = vi.fn();

vi.mock('../../src/db/db.js', () => ({
  pool: { query: mockQuery }
}));

describe('presence.service.ts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it('calls pool.query with correct INSERT SQL and params', async () => {
    mockQuery.mockResolvedValue({ rows: [] });

    const { recordPresence } = await import('../../src/services/presence.service.js');
    await recordPresence({
      airport: 'LHR',
      kiosk_id: 'K-007',
      location: 'Terminal 5 Departure Hall',
      qr_instance_id: '550e8400-e29b-41d4-a716-446655440000'
    });

    expect(mockQuery).toHaveBeenCalledOnce();
    const [sql, params] = mockQuery.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('INSERT INTO proof_of_presence');
    expect(params).toEqual([
      'LHR',
      'K-007',
      'Terminal 5 Departure Hall',
      '550e8400-e29b-41d4-a716-446655440000'
    ]);
  });

  it('propagates error on pool failure', async () => {
    mockQuery.mockRejectedValue(new Error('DB unavailable'));

    const { recordPresence } = await import('../../src/services/presence.service.js');
    await expect(
      recordPresence({
        airport: 'LHR',
        kiosk_id: 'K-007',
        location: 'Terminal 5',
        qr_instance_id: '550e8400-e29b-41d4-a716-446655440000'
      })
    ).rejects.toThrow('DB unavailable');
  });
});
