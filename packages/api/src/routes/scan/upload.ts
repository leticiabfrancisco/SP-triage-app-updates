import type { FastifyInstance } from 'fastify';
import { verifyToken } from '../../services/jwt.service.js';
import { uploadImage } from '../../services/blob.service.js';
import { createScanRecord } from '../../services/scan.service.js';

export async function uploadRoute(app: FastifyInstance): Promise<void> {
  app.post<{
    Body: { image: string; ref: string; process: string };
  }>('/scan/upload', async (request, reply) => {
    // Auth
    const authHeader = request.headers['authorization'] ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) return reply.status(401).send({ error: 'Unauthorized' });

    let payload: ReturnType<typeof verifyToken>;
    try {
      payload = verifyToken(token);
    } catch {
      return reply.status(401).send({ error: 'Unauthorized' });
    }

    const { image, ref, process: proc } = request.body ?? {};

    if (!image) return reply.status(400).send({ error: 'Missing required field: image' });
    if (!ref) return reply.status(400).send({ error: 'Missing required field: ref' });
    if (!proc) return reply.status(400).send({ error: 'Missing required field: process' });
    if (proc !== 'form-scan') return reply.status(400).send({ error: 'Invalid process value' });

    if (payload.ref !== ref) return reply.status(401).send({ error: 'Unauthorized' });

    const blobName = `${payload.ref}_${Date.now()}.jpg`;
    let blob_url: string;
    try {
      blob_url = await uploadImage(image, blobName);
    } catch (err) {
      app.log.error(err, 'Blob upload failed');
      try {
        await createScanRecord({
          ref: payload.ref,
          process: 'form-scan',
          outcome: 'failure',
          failure_reason: 'upload_error',
        });
      } catch (dbErr) {
        app.log.error(dbErr, 'DB write failed after blob upload failure');
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }

    let scan_id: string;
    try {
      ({ scan_id } = await createScanRecord({
        ref: payload.ref,
        process: 'form-scan',
        outcome: 'success',
        blob_url,
      }));
    } catch (err) {
      app.log.error(err, 'DB write failed after successful blob upload');
      scan_id = '';
    }

    return reply.send({ blob_url, scan_id });
  });
}
