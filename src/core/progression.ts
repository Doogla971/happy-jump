/** Progression et réglages, sans dépendance au moteur ni à la page. */
export const NB_NIVEAUX = 7;
export const NB_ETINCELLES = 3;
export const CLE = 'happy-jump-2027';

export interface Cours { niveau: number; etincelles: number[]; pointDeControle: boolean }
export interface Sauvegarde { v: 1; fragments: number[]; cours: Cours | null; son: boolean; effetsReduits: boolean }
type Stockage = Pick<Storage, 'getItem' | 'setItem'>;

export const sauvegardeVide = (): Sauvegarde => ({ v: 1, fragments: [], cours: null, son: true, effetsReduits: false });

const entiers = (x: unknown, min: number, max: number): number[] =>
  Array.isArray(x) ? [...new Set(x.filter((n): n is number => Number.isInteger(n) && n >= min && n <= max))].sort((a, b) => a - b) : [];

/** Lit une sauvegarde ; tout contenu invalide est ignoré plutôt que de bloquer le jeu. */
export function lire(stockage: Stockage | null): Sauvegarde {
  const base = sauvegardeVide();
  try {
    const brut = JSON.parse(stockage?.getItem(CLE) ?? 'null') as Partial<Sauvegarde> | null;
    if (!brut || typeof brut !== 'object' || brut.v !== 1) return base;
    // Les fragments s'obtiennent dans l'ordre : on s'arrête au premier manquant.
    const f = entiers(brut.fragments, 1, NB_NIVEAUX);
    base.fragments = f.filter((n, i) => n === i + 1);
    base.son = brut.son !== false;
    base.effetsReduits = brut.effetsReduits === true;
    const c = brut.cours;
    if (c && typeof c === 'object' && Number.isInteger(c.niveau) && estDebloque(base, c.niveau)) {
      base.cours = { niveau: c.niveau, etincelles: entiers(c.etincelles, 0, NB_ETINCELLES - 1), pointDeControle: c.pointDeControle === true };
    }
  } catch { /* sauvegarde illisible : on repart de zéro */ }
  return base;
}

export function ecrire(stockage: Stockage | null, s: Sauvegarde): boolean {
  try { stockage?.setItem(CLE, JSON.stringify(s)); return !!stockage; } catch { return false; }
}

export function estDebloque(s: Sauvegarde, niveau: number): boolean {
  return niveau >= 1 && niveau <= NB_NIVEAUX && (niveau === 1 || s.fragments.includes(niveau - 1));
}

export function terminerNiveau(s: Sauvegarde, niveau: number): void {
  if (!estDebloque(s, niveau)) return;
  if (!s.fragments.includes(niveau)) s.fragments.push(niveau);
  s.cours = null;
}

/** Efface la progression, garde les réglages. */
export function recommencer(s: Sauvegarde): void { s.fragments = []; s.cours = null; }

export type Soutien = 'rien' | 'indice' | 'aide';
/** Compte les chutes par passage : indice à la 2e, aide facultative proposée à la 4e. */
export class Chutes {
  private n = new Map<string, number>();
  private refus = new Set<string>();
  noter(passage: string): Soutien {
    const n = (this.n.get(passage) ?? 0) + 1;
    this.n.set(passage, n);
    if (n >= 4 && !this.refus.has(passage)) return 'aide';
    return n >= 2 ? 'indice' : 'rien';
  }
  /** La proposition ne revient plus pour ce passage. */
  clore(passage: string): void { this.refus.add(passage); }
}
