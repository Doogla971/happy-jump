/** Compteur anonyme : seulement des nombres, aucune information sur les personnes. */
export type Jour = { joueurs: number; parties: number };
export type Total = Jour & { jours: Record<string, Jour> };
export interface Reserve {
  getWithMetadata(cle: string, o: { type: 'json'; consistency: 'strong' }): Promise<{ data: unknown; etag?: string } | null>;
  set(cle: string, valeur: string, o: { onlyIfMatch: string } | { onlyIfNew: true }): Promise<{ modified: boolean }>;
}
const CLE = 'total';
const vide = (): Total => ({ joueurs: 0, parties: 0, jours: {} });
const attendre = (ms: number): Promise<void> => new Promise((ok) => { setTimeout(ok, ms); });
export const jourDeParis = (d: Date): string => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

export async function lireTotal(r: Reserve): Promise<Total> {
  return ((await r.getWithMetadata(CLE, { type: 'json', consistency: 'strong' }))?.data as Total | undefined) ?? vide();
}
/** Ajoute une partie. Si deux joueurs arrivent ensemble, l'écriture est refusée puis recommencée : aucun n'est perdu. */
export async function ajouterPartie(r: Reserve, nouveau: boolean, date = new Date(), essais = 12): Promise<boolean> {
  for (let i = 0; i < essais; i++) {
    const lu = await r.getWithMetadata(CLE, { type: 'json', consistency: 'strong' });
    if (lu && !lu.etag) return false;
    const t = (lu?.data as Total | undefined) ?? vide(); const j = (t.jours[jourDeParis(date)] ??= { joueurs: 0, parties: 0 });
    t.parties++; j.parties++; if (nouveau) { t.joueurs++; j.joueurs++; }
    if ((await r.set(CLE, JSON.stringify(t), lu ? { onlyIfMatch: lu.etag! } : { onlyIfNew: true })).modified) return true;
    await attendre(Math.random() * 40 * (i + 1));
  }
  return false;
}
