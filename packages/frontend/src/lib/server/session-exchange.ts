import { env } from '$env/dynamic/private';

function timeout(ms: number): Promise<never> {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}

async function callExchange(token: string): Promise<{ status: number; body: { token?: string; error?: string } }> {
  const res = await fetch(`${env.API_BASE_URL}/api/session/exchange`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.INTERNAL_API_KEY ?? ''
    },
    body: JSON.stringify({ token })
  });
  const body = await res.json();
  return { status: res.status, body };
}

// Fail-open wrapper (research.md Decision 5/8): never throws, always resolves to the token
// that should be used going forward (extended on success, original on any failure).
export async function exchangeSession(token: string): Promise<string> {
  try {
    const { status, body } = await Promise.race([callExchange(token), timeout(500)]);

    if (status === 200 && typeof body.token === 'string') {
      console.info({ component: 'session-exchange', outcome: 'extended' });
      return body.token;
    }

    if (status === 401 && body.error === 'expired') {
      console.warn({ component: 'session-exchange', outcome: 'skipped', reason: 'expired' });
      return token;
    }

    if (status === 401 && body.error === 'invalid') {
      console.error({ component: 'session-exchange', outcome: 'skipped', reason: 'invalid' });
      return token;
    }

    console.error({ component: 'session-exchange', outcome: 'skipped', reason: 'error' });
    return token;
  } catch (err) {
    if (err instanceof Error && err.message === 'timeout') {
      console.warn({ component: 'session-exchange', outcome: 'skipped', reason: 'timeout' });
    } else {
      console.error({ component: 'session-exchange', outcome: 'skipped', reason: 'error' });
    }
    return token;
  }
}
