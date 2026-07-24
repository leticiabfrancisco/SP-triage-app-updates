import type { FastifyPluginAsync } from 'fastify';
import { requireApiKey } from '../../middleware/auth.js';
import { recordPresence } from '../../services/presence.service.js';
import {
  PresenceRecordBodySchema,
  PresenceRecordResponseSchema,
  ErrorResponseSchema
} from '../../schemas/presence-record.schema.js';

export const presenceRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: { airport: string; kiosk_id: string; location: string; qr_instance_id: string };
  }>(
    '/presence/record',
    {
      preHandler: requireApiKey,
      schema: {
        body: PresenceRecordBodySchema,
        response: {
          201: PresenceRecordResponseSchema,
          400: ErrorResponseSchema,
          401: ErrorResponseSchema
        }
      }
    },
    async (request, reply) => {
      const { airport, kiosk_id, location, qr_instance_id } = request.body;

      await recordPresence({ airport, kiosk_id, location, qr_instance_id });

      return reply.code(201).send({ recorded: true });
    }
  );
};
