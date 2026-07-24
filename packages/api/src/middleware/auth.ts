import type { FastifyRequest, FastifyReply } from 'fastify';

export async function requireApiKey(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const provided = req.headers['x-api-key'];
  const expected = process.env.INTERNAL_API_KEY;

  if (!provided || provided !== expected) {
    await reply.code(401).send({ error: 'Unauthorized' });
  }
}
