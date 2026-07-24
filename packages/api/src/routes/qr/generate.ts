import type { FastifyPluginAsync } from 'fastify';
import { requireApiKey } from '../../middleware/auth.js';
import { signToken } from '../../services/jwt.service.js';
import {
  QrGenerateBodySchema,
  QrGenerateResponseSchema,
  ErrorResponseSchema
} from '../../schemas/qr-generate.schema.js';
import type { QrPayload } from '../../types/payload.js';

const VALID_PROCESSES = new Set(['form-scan', 'kiosk-verification']);
const KIOSK_REQUIRED = ['airport', 'location', 'kiosk_id', 'qr_instance_id'];

function validateBody(body: Record<string, unknown>): { error: string } | QrPayload {
  const { process, ref, exp } = body;

  if (!VALID_PROCESSES.has(process as string)) {
    return { error: `process must be one of: ${[...VALID_PROCESSES].join(', ')}` };
  }

  const now = Math.floor(Date.now() / 1000);
  if (typeof exp !== 'number' || exp <= now) {
    return { error: 'exp must be a future Unix timestamp' };
  }

  if (!ref || typeof ref !== 'string') {
    return { error: 'ref is required' };
  }

  if (process === 'kiosk-verification') {
    for (const field of KIOSK_REQUIRED) {
      if (!body[field] || typeof body[field] !== 'string') {
        return { error: `${field} is required for kiosk-verification` };
      }
    }
  }

  return body as unknown as QrPayload;
}

export const generateRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: Record<string, unknown> }>(
    '/qr/generate',
    {
      config: { rateLimit: { max: 100, timeWindow: '1 minute' } },
      preHandler: requireApiKey,
      schema: {
        body: QrGenerateBodySchema,
        response: {
          200: QrGenerateResponseSchema,
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          429: ErrorResponseSchema
        }
      }
    },
    async (request, reply) => {
      const result = validateBody(request.body);

      if ('error' in result) {
        return reply.code(400).send(result);
      }

      const token = signToken(result);
      const baseUrl = process.env.SHOPPER_BASE_URL ?? 'https://shopper.planet.com';
      const url = `${baseUrl}?t=${token}`;
      return reply.code(200).send({ url });
    }
  );
};
