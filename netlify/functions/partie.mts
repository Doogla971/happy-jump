import { getStore } from '@netlify/blobs';
import { ajouterPartie, type Reserve } from '../../serveur/compteur';

/** Reçoit « une partie commence ». Ne lit et n'enregistre ni adresse, ni appareil, ni cookie. */
export default async (req: Request): Promise<Response> => {
  if (req.headers.get('sec-fetch-site') !== 'same-origin') return new Response(null, { status: 403 });
  const nouveau = new URL(req.url).searchParams.get('premiere') === '1';
  const ok = await ajouterPartie(getStore('compteur') as unknown as Reserve, nouveau);
  return new Response(null, { status: ok ? 204 : 503, headers: { 'Cache-Control': 'no-store' } });
};
export const config = { path: '/api/partie', method: 'POST', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
