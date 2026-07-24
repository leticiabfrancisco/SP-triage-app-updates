import { env } from '$env/dynamic/public';
import type { Handle } from '@sveltejs/kit';

if (!env.PUBLIC_PORTAL_URL) {
  throw new Error('PUBLIC_PORTAL_URL env var must be set');
}

export const handle: Handle = async ({ event, resolve }) => resolve(event);
