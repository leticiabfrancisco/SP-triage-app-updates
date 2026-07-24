import { pool } from '../db/db.js';

interface ScanParams {
  ref: string;
  process: string;
  outcome: 'success' | 'failure';
  failure_reason?: string;
  blob_url?: string;
}

export async function createScanRecord(params: ScanParams): Promise<{ scan_id: string }> {
  const { ref, process, outcome, failure_reason = null, blob_url = null } = params;

  const result = await pool.query<{ id: string }>(
    `INSERT INTO scans (ref, process, outcome, failure_reason, blob_url)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [ref, process, outcome, failure_reason, blob_url]
  );

  return { scan_id: result.rows[0].id };
}
