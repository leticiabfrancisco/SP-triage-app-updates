import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
  const airport = url.searchParams.get('airport');
  const location = url.searchParams.get('location');
  const kiosk_id = url.searchParams.get('kiosk_id');

  if (!airport || !location || !kiosk_id) {
    throw redirect(302, '/error');
  }

  return { config: { airport, location, kiosk_id } };
};
