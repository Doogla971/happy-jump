import { describe, expect, it } from 'vitest';
import { Chutes, CLE, ecrire, estDebloque, lire, recommencer, sauvegardeVide, terminerNiveau } from '../src/core/progression';
import { niveau1 } from '../src/levels/niveau1';
import { NIVEAUX } from '../src/levels/niveaux';
import { problemes, trous } from '../src/levels/types';

const memoire = (v: string | null = null) => ({ v, getItem(k: string) { return k === CLE ? this.v : null; }, setItem(_: string, x: string) { this.v = x; } });

describe('sauvegarde', () => {
  it('se relit à l\'identique', () => {
    const m = memoire(); const s = sauvegardeVide();
    terminerNiveau(s, 1); s.son = false; s.cours = { niveau: 2, etincelles: [0, 2], pointDeControle: true };
    expect(ecrire(m, s)).toBe(true); expect(lire(m)).toEqual(s);
  });
  it.each(['{', 'null', '[]', '{"v":9}', '"x"'])('ignore un contenu invalide : %s', (t) => expect(lire(memoire(t))).toEqual(sauvegardeVide()));
  it('écarte les fragments impossibles et un niveau verrouillé', () => {
    const s = lire(memoire(JSON.stringify({ v: 1, fragments: [1, 2, 5, 99, 'a'], cours: { niveau: 6, etincelles: [7] } })));
    expect(s.fragments).toEqual([1, 2]); expect(s.cours).toBeNull();
  });
  it('fonctionne sans stockage', () => {
    expect(lire(null)).toEqual(sauvegardeVide()); expect(ecrire(null, sauvegardeVide())).toBe(false);
    expect(ecrire({ getItem: () => null, setItem: () => { throw new Error('plein'); } }, sauvegardeVide())).toBe(false);
  });
});
describe('progression', () => {
  it('débloque les niveaux dans l\'ordre', () => {
    const s = sauvegardeVide();
    expect(estDebloque(s, 1)).toBe(true); expect(estDebloque(s, 2)).toBe(false);
    terminerNiveau(s, 3); expect(s.fragments).toEqual([]);
    terminerNiveau(s, 1); terminerNiveau(s, 1); expect(s.fragments).toEqual([1]); expect(estDebloque(s, 2)).toBe(true); expect(estDebloque(s, 8)).toBe(false);
  });
  it('recommencer garde les réglages', () => { const s = sauvegardeVide(); s.son = false; terminerNiveau(s, 1); recommencer(s); expect(s.fragments).toEqual([]); expect(s.son).toBe(false); });
  it('propose un indice puis une aide', () => {
    const c = new Chutes(); expect([1, 2, 3, 4].map(() => c.noter('a'))).toEqual(['rien', 'indice', 'indice', 'aide']);
    c.clore('a'); expect(c.noter('a')).toBe('indice'); expect(c.noter('b')).toBe('rien');
  });
});
describe('niveau 1', () => {
  it('est entièrement réalisable', () => expect(problemes(niveau1)).toEqual([]));
  it('refuse un piège mal placé', () => expect(problemes({ ...niveau1, pics: [[29, 2]], creatures: [{ x: 41, de: 40, a: 46 }], stalactites: [[60, 7]] })).toHaveLength(3));
  it('a des trous de trois tuiles au plus', () => { expect(trous(niveau1)).toHaveLength(3); for (const t of trous(niveau1)) expect(t.fin - t.debut).toBeLessThanOrEqual(3); });
});
describe('les sept niveaux', () => {
  it('sont sept, dans l\'ordre', () => expect(NIVEAUX.map((n) => n.numero)).toEqual([1, 2, 3, 4, 5, 6, 7]));
  it.each(NIVEAUX.map((n) => [n.nom, n] as const))('%s : tout est atteignable et les pièges sont bien placés', (_, n) => expect(problemes(n)).toEqual([]));
});
