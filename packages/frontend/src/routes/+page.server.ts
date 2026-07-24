import { redirect } from '@sveltejs/kit';
import { decodeToken } from '$lib/jwt/validate';
import { VALID_PROCESSES } from '$lib/i18n/languages';
import type { ValidProcess } from '$lib/i18n/languages';
import { env } from '$env/dynamic/private';
import { exchangeSession } from '$lib/server/session-exchange';
import type { PageServerLoad } from './$types';

function timeout(ms: number): Promise<never> {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}

async function recordProofOfPresence(payload: Record<string, unknown>): Promise<void> {
  const res = await fetch(`${env.API_BASE_URL}/api/presence/record`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.INTERNAL_API_KEY ?? ''
    },
    body: JSON.stringify({
      airport: payload.airport,
      kiosk_id: payload.kiosk_id,
      location: payload.location,
      qr_instance_id: payload.qr_instance_id
    })
  });

  if (!res.ok) {
    throw new Error(`Presence record API returned ${res.status}`);
  }
}

export const load: PageServerLoad = async ({ url }) => {
  const raw = url.searchParams.get('t');
  const token = raw?.trim() ?? '';

  if (!token) throw redirect(302, '/error');

  const payload = decodeToken(token);
  if (!payload) throw redirect(302, '/error');

  if (!VALID_PROCESSES.includes(payload.process as ValidProcess)) {
    throw redirect(302, '/error');
  }

  if (payload.process === 'kiosk-verification') {
    try {
      await Promise.race([recordProofOfPresence(payload), timeout(500)]);
      console.info({
        component: 'proof-of-presence',
        outcome: 'recorded',
        airport: payload.airport,
        kiosk_id: payload.kiosk_id
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'timeout') {
        console.warn({ component: 'proof-of-presence', outcome: 'timed_out' });
      } else {
        console.error({ component: 'proof-of-presence', outcome: 'errored', err });
      }
    }
  }

  return { token: await exchangeSession(token), process: payload.process };
};
