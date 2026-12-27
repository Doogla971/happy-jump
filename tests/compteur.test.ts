import { afterEach, describe, expect, it, vi } from 'vitest';
import { ajouterPartie, jourDeParis, lireTotal, type Reserve } from '../serveur/compteur';

const memoire = new Map<string, { v: string; etag: string }>(); let version = 0;
const reserve: Reserve = {
  async getWithMetadata(c) { await new Promise((ok) => { setTimeout(ok, 1); }); const x = memoire.get(c); return x ? { data: JSON.parse(x.v), etag: x.etag } : null; },
  async set(c, v, o) { const x = memoire.get(c); if ('onlyIfNew' in o ? !!x : x?.etag !== o.onlyIfMatch) return { modified: false }; memoire.set(c, { v, etag: `e${++version}` }); return { modified: true }; },
};
vi.mock('@netlify/blobs', () => ({ getStore: () => reserve }));
const partie = (await import('../netlify/functions/partie.mts')).default, compteur = (await import('../netlify/functions/compteur.mts')).default;
const demande = (code: string): Request => new Request('https://x.fr/compteur', { method: 'POST', body: new URLSearchParams({ code }) });
afterEach(() => { memoire.clear(); vi.unstubAllEnvs(); });

describe('compteur', () => {
  it('ne perd aucune partie quand plusieurs joueurs arrivent ensemble', async () => {
    const r = await Promise.all(Array.from({ length: 8 }, (_, i) => ajouterPartie(reserve, i < 5)));
    expect(r.every(Boolean)).toBe(true); expect(await lireTotal(reserve)).toMatchObject({ joueurs: 5, parties: 8 });
  });
  it('range les parties au jour de Paris', () => { expect(jourDeParis(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01'); });
  it('refuse les envois venus d\'un autre site', async () => {
    expect((await partie(new Request('https://x.fr/api/partie?premiere=1', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' } }))).status).toBe(403);
    expect((await partie(new Request('https://x.fr/api/partie?premiere=1', { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' } }))).status).toBe(204);
    expect(await lireTotal(reserve)).toMatchObject({ joueurs: 1, parties: 1 });
  });
  it('ne montre le total qu\'avec le bon code', async () => {
    await ajouterPartie(reserve, true); vi.stubEnv('COMPTEUR_CODE', '');
    expect((await compteur(demande(''))).status).toBe(503);
    vi.stubEnv('COMPTEUR_CODE', 'code-de-test');
    const non = await compteur(demande('mauvais')); expect(non.status).toBe(401); expect(await non.text()).not.toContain('parties</p>');
    const oui = await compteur(demande('code-de-test')); expect(oui.status).toBe(200); expect(await oui.text()).toContain('<b>1</b>joueurs');
    expect(oui.headers.get('set-cookie')).toBeNull();
    vi.stubEnv('COMPTEUR_CODE', ' "code-de-test"\n'); expect((await compteur(demande('code-de-test '))).status).toBe(200); expect((await compteur(demande('Code-de-test'))).status).toBe(401);
  });
});
