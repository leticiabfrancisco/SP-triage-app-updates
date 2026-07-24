import type { FastifyPluginAsync } from 'fastify';
import { signToken } from '../../services/jwt.service.js';
import {
  KioskTokenQuerySchema,
  KioskTokenResponseSchema,
  ErrorResponseSchema
} from '../../schemas/kiosk-token.schema.js';

const KIOSK_ROTATION_SECONDS = Number(process.env.KIOSK_ROTATION_SECONDS ?? 20);

export const kioskTokenRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { airport?: string; location?: string; kiosk_id?: string } }>(
    '/kiosk/token',
    {
      config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
      schema: {
        querystring: KioskTokenQuerySchema,
        response: {
          200: KioskTokenResponseSchema,
          400: ErrorResponseSchema,
          429: ErrorResponseSchema
        }
      }
    },
    async (request, reply) => {
      const { airport, location, kiosk_id } = request.query;

      if (!airport || !location || !kiosk_id) {
        return reply.status(400).send({ error: 'airport, location, and kiosk_id are required' });
      }

      const now = Math.floor(Date.now() / 1000);
      const expiresIn = KIOSK_ROTATION_SECONDS;

      const payload = {
        process: 'kiosk-verification' as const,
        ref: kiosk_id,
        airport,
        location,
        kiosk_id,
        qr_instance_id: crypto.randomUUID(),
        exp: now + expiresIn
      };

      const token = signToken(payload);
      const baseUrl = process.env.SHOPPER_BASE_URL ?? '';
      const url = `${baseUrl}?t=${token}`;

      return reply.status(200).send({ url, expiresIn });
    }
  );
};
