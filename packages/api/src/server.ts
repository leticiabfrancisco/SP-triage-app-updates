import 'dotenv/config';
import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { generateRoute } from './routes/qr/generate.js';
import { uploadRoute } from './routes/scan/upload.js';
import { failureRoute } from './routes/scan/failure.js';
import { kioskTokenRoute } from './routes/kiosk/token.js';
import { presenceRoute } from './routes/presence/record.js';
import { sessionExchangeRoute } from './routes/session/exchange.js';

const JWT_SECRET = process.env.JWT_SECRET ?? '';
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET env var must be set and at least 32 characters');
}

const app = Fastify({ logger: true, bodyLimit: 8 * 1024 * 1024 });

await app.register(rateLimit, {
  global: false
});

await app.register(generateRoute, { prefix: '/api' });
await app.register(uploadRoute, { prefix: '/api' });
await app.register(failureRoute, { prefix: '/api' });
await app.register(kioskTokenRoute, { prefix: '/api' });
await app.register(presenceRoute, { prefix: '/api' });
await app.register(sessionExchangeRoute, { prefix: '/api' });

const port = Number(process.env.PORT ?? 3000);
await app.listen({ port, host: '0.0.0.0' });
