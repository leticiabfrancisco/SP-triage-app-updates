import type { FastifyInstance } from 'fastify';
import { verifyToken } from '../../services/jwt.service.js';
import { createScanRecord } from '../../services/scan.service.js';

const VALID_FAILURE_REASONS = ['blur', 'skew', 'low_light', 'incomplete'] as const;
type FailureReason = (typeof VALID_FAILURE_REASONS)[number];

export async function failureRoute(app: FastifyInstance): Promise<void> {
  app.post<{
    Body: { ref: string; process: string; failure_reason: string };
  }>('/scan/failure', async (request, reply) => {
    const authHeader = request.headers['authorization'] ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) return reply.status(401).send({ error: 'Unauthorized' });

    let payload: ReturnType<typeof verifyToken>;
    try {
      payload = verifyToken(token);
    } catch {
      return reply.status(401).send({ error: 'Unauthorized' });
    }

    const { ref, process: proc, failure_reason } = request.body ?? {};

    if (!ref || !proc || !failure_reason)
      return reply.status(400).send({ error: 'Missing required fields' });

    if (payload.ref !== ref) return reply.status(403).send({ error: 'ref mismatch' });

    if (!(VALID_FAILURE_REASONS as readonly string[]).includes(failure_reason)) {
      return reply.status(400).send({ error: 'Invalid failure_reason' });
    }

    const { scan_id } = await createScanRecord({
      ref: payload.ref,
      process: 'form-scan',
      outcome: 'failure',
      failure_reason: failure_reason as FailureReason,
      blob_url: undefined,
    });

    return reply.send({ scan_id });
  });
}
