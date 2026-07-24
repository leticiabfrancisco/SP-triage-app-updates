import { pool } from '../db/db.js';

export interface ProofOfPresenceRecord {
  airport: string;
  kiosk_id: string;
  location: string;
  qr_instance_id: string;
}

export async function recordPresence(data: ProofOfPresenceRecord): Promise<void> {
  const { airport, kiosk_id, location, qr_instance_id } = data;

  await pool.query(
    `INSERT INTO proof_of_presence (airport, kiosk_id, location, qr_instance_id)
     VALUES ($1, $2, $3, $4)`,
    [airport, kiosk_id, location, qr_instance_id]
  );
}
