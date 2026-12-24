/** Unités : tuiles de 16 px. `haut` est la hauteur du dessus depuis le bas du niveau. */
export type Bande = readonly [debut: number, fin: number, haut: number];
export interface Message { x: number; clavier: string; tactile: string }
export interface Decor { type: string; x: number }
/** Créatures grognonnes : au sol (bonhomme, réveil) ou flottantes (lanterne, nuage). `x` au départ, ronde entre `de` et `a`. */
export interface Creature { type?: 'bonhomme' | 'reveil' | 'lanterne' | 'nuage'; x: number; de: number; a: number }
export interface Niveau {
  numero: number; nom: string; longueur: number;
  sol: Bande[]; plateformes: Bande[];
  etincelles: readonly (readonly [x: number, haut: number])[];
  depart: number; pointDeControle: number; sortie: number;
  creatures: Creature[];
  /** Obstacles bas posés sur le sol, d'une tuile de haut : première tuile, largeur. */
  blocs?: (readonly [x: number, largeur: number])[];
  /** Plateformes mobiles lentes de 5 tuiles : première tuile, hauteur, trajet vers la droite. */
  mobiles?: (readonly [x: number, haut: number, trajet: number])[];
  /** Nuages à rebond de 7 tuiles : première tuile, hauteur. */
  rebonds?: (readonly [x: number, haut: number])[];
  /** Jets de vapeur intermittents : tuile, décalage du cycle en millisecondes. */
  jets?: (readonly [x: number, decalage: number])[];
  /** Pics posés au sol : première tuile et nombre de tuiles. */
  pics: (readonly [x: number, largeur: number])[];
  /** Stalactites accrochées sous une plateforme dont le dessus est à `haut`. Avec une distance de
   *  déclenchement (en pixels) de 128, elle tombe devant un joueur qui court : c'est une démonstration sans danger. */
  stalactites: (readonly [x: number, haut: number, distance?: number])[];
  messages: Message[]; decor: Decor[]; indice: string;
}
export const TUILE = 16;
export const LIGNES = 17;
export const HAUTEUR = TUILE * LIGNES;

/** Limites de saut que chaque niveau doit respecter, avec de la marge sur les capacités réelles de Piko. */
export const SAUT = { hauteur: 3, largeur: 4, rebond: 6 } as const;
export const LARGEUR_MOBILE = 5;
export const LARGEUR_REBOND = 7;

export const solSous = (n: Niveau, x: number): number => n.sol.find(([a, b]) => x >= a && x < b)?.[2] ?? 0;

/** Trous entre deux bandes de sol ; leur identifiant sert à compter les chutes. */
export function trous(n: Niveau): { id: string; debut: number; fin: number; haut: number }[] {
  const s = [...n.sol].sort((a, b) => a[0] - b[0]);
  return s.slice(1).flatMap((b, i) => (b[0] > s[i][1] ? [{ id: `trou-${i + 1}`, debut: s[i][1], fin: b[0], haut: Math.min(s[i][2], b[2]) }] : []));
}

/** Piko repart quelques tuiles avant un piège, jamais au milieu. */
export const RECUL = 4;

/** Vérifie que chaque étincelle et la sortie sont atteignables depuis le départ. */
export function problemes(n: Niveau): string[] {
  const nuages = (n.rebonds ?? []).map(([x, h]): Bande => [x, x + LARGEUR_REBOND, h]);
  const bandes: Bande[] = [...n.sol, ...n.plateformes, ...nuages, ...(n.mobiles ?? []).map(([x, h, t]): Bande => [x, x + LARGEUR_MOBILE + t, h])];
  const vus = new Set<Bande>(bandes.filter(([a, b]) => n.depart >= a && n.depart < b));
  const file = [...vus];
  while (file.length) {
    const p = file.pop()!;
    for (const q of bandes) {
      const ecart = Math.max(0, q[0] - p[1], p[0] - q[1]);
      if (!vus.has(q) && ecart <= SAUT.largeur && q[2] - p[2] <= (nuages.includes(p) ? SAUT.rebond : SAUT.hauteur)) { vus.add(q); file.push(q); }
    }
  }
  const pb: string[] = [];
  for (const b of bandes) if (!vus.has(b)) pb.push(`bande inaccessible ${b.join(',')}`);
  n.etincelles.forEach(([x, h], i) => {
    if (![...vus].some((p) => x >= p[0] && x < p[1] && h > p[2] && h - p[2] <= (nuages.includes(p) ? SAUT.rebond + 2 : SAUT.hauteur + 1))) pb.push(`étincelle ${i + 1} hors de portée`);
  });
  for (const [nom, x] of [['départ', n.depart], ['point de contrôle', n.pointDeControle], ['sortie', n.sortie]] as const)
    if (!solSous(n, x)) pb.push(`${nom} au-dessus du vide`);
  const plat = (de: number, a: number): boolean => { const h = solSous(n, de); for (let x = de; x <= a; x++) if (!h || solSous(n, x) !== h || (n.blocs ?? []).some(([b, l]) => x >= b && x < b + l)) return false; return true; };
  for (const [x, l] of n.pics) {
    if (l > 2) pb.push(`pics trop larges en ${x}`);
    if (!plat(x - RECUL, x + l + 1)) pb.push(`pics sans élan ou sans réception en ${x}`);
    if (Math.abs(x - n.pointDeControle) < 3 || Math.abs(x - n.depart) < 6) pb.push(`pics trop près d'un point de départ en ${x}`);
  }
  for (const b of n.creatures) if (!plat(b.de, b.a) || b.x < b.de || b.x > b.a) pb.push(`ronde impossible en ${b.x}`);
  for (const [x] of n.jets ?? []) if (!plat(x - RECUL, x + 2)) pb.push(`jet sans élan en ${x}`);
  for (const [x, l] of n.blocs ?? []) if (solSous(n, x - 1) !== solSous(n, x + l) || l > 2) pb.push(`bloc mal posé en ${x}`);
  for (const [x, h] of n.stalactites) if (!n.plateformes.some(([a, b, y]) => y === h && x >= a && x < b) || !plat(x - RECUL, x)) pb.push(`stalactite mal accrochée en ${x}`);
  if (n.etincelles.length !== 3) pb.push('il faut trois étincelles');
  return pb;
}
