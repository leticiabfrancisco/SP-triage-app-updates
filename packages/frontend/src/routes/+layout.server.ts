import { redirect } from '@sveltejs/kit';
import jwt from 'jsonwebtoken';
import type { LayoutServerLoad } from './$types';
import { env } from '$env/dynamic/private'; 

export const load: LayoutServerLoad = async ({ url }) => {
  const token = url.searchParams.get('t');

  if (url.pathname === '/error') {
    return { token: null };
  }

  if (token) {
    const secret = env.JWT_SECRET ?? '';
    try {
      jwt.verify(token, secret);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        console.warn({ component: 'session-validation', outcome: 'rejected', reason: 'expired' });
      } else {
        console.error({ component: 'session-validation', outcome: 'rejected', reason: 'invalid' });
      }
      throw redirect(302, '/error');
    }
  }

  return { token: token ?? null, isKiosk: url.pathname.startsWith('/kiosk') };
};
