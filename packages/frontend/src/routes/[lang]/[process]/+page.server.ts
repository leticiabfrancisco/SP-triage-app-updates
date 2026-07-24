import { redirect } from '@sveltejs/kit';
import { decodeToken } from '$lib/jwt/validate';
import { LANGUAGES, VALID_PROCESSES } from '$lib/i18n/languages';
import type { ValidProcess } from '$lib/i18n/languages';
import { pool } from '$lib/server/db';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
  const { lang, process } = params;
  const token = url.searchParams.get('t') ?? '';

  if (!token) throw redirect(302, '/error');

  const language = LANGUAGES.find(l => l.code === lang);
  if (!language) throw redirect(302, '/error');

  const payload = decodeToken(token);
  if (!payload) throw redirect(302, '/error');

  if (payload.process !== process) throw redirect(302, '/error');
  if (!VALID_PROCESSES.includes(process as ValidProcess)) throw redirect(302, '/error');

  let alreadyScanned = false;

  // Kiosk verification does not require a previous scan lookup.
  if (process === 'form-scan') {
    try {
      const result = await pool.query(
        'SELECT id FROM scans WHERE ref = $1 AND outcome = $2 LIMIT 1',
        [payload.ref, 'success']
      );
      alreadyScanned = result.rows.length > 0;
    } catch {
      // Fail-open for local/dev resilience when DB is temporarily unavailable.
      alreadyScanned = false;
    }
  }

  return { token, language, process, payload, alreadyScanned };
};
