import type { FastifyPluginAsync } from 'fastify';
import { requireApiKey } from '../../middleware/auth.js';
import { exchangeToken } from '../../services/session.service.js';
import {
  SessionExchangeBodySchema,
  SessionExchangeResponseSchema,
  ErrorResponseSchema
} from '../../schemas/session-exchange.schema.js';

export const sessionExchangeRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: { token: string } }>(
    '/session/exchange',
    {
      preHandler: requireApiKey,
      config: { rateLimit: { max: 300, timeWindow: '1 minute' } },
      schema: {
        body: SessionExchangeBodySchema,
        response: {
          200: SessionExchangeResponseSchema,
          400: ErrorResponseSchema,
          401: ErrorResponseSchema,
          429: ErrorResponseSchema
        }
      }
    },
    async (request, reply) => {
      const result = exchangeToken(request.body.token);

      if (!result.ok) {
        return reply.code(401).send({ error: result.reason });
      }

      return reply.code(200).send({ token: result.token });
    }
  );
};
