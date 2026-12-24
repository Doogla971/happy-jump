import { niveau1 } from './niveau1';
import type { Niveau } from './types';

const meme = (x: number, texte: string) => ({ x, clavier: texte, tactile: texte });
const suite = (types: string[], xs: number[]) => xs.map((x, i) => ({ type: types[i % types.length], x }));

const niveau2: Niveau = {
  numero: 2, nom: 'La forêt des lanternes', longueur: 190,
  sol: [[0, 30, 3], [33, 58, 3], [61, 72, 4], [86, 118, 3], [121, 150, 4], [153, 190, 3]],
  plateformes: [[46, 52, 6], [73, 78, 6], [80, 85, 6], [95, 101, 6], [103, 109, 8]],
  blocs: [[18, 2], [41, 2], [131, 2], [170, 2]],
  etincelles: [[49, 8], [82, 8], [106, 10]],
  depart: 4, pointDeControle: 89, sortie: 180,
  creatures: [{ x: 54, de: 50, a: 56 }, { type: 'lanterne', x: 114, de: 111, a: 116 }, { type: 'lanterne', x: 144, de: 137, a: 147 }, { x: 163, de: 157, a: 167 }],
  pics: [[66, 1], [98, 2], [125, 2]], stalactites: [],
  messages: [meme(4, 'La forêt des lanternes… Suis la lumière !'), meme(12, 'Un tronc ! Saute par-dessus.'), meme(62, 'Attention aux ronces !'), meme(70, 'Saute de planche en planche.'), meme(107, 'Même les lanternes grognent, ici !'), meme(172, 'La porte est juste là !')],
  indice: 'Prends ton élan et saute au bord de la plateforme.',
  decor: suite(['buisson', 'champignon', 'buisson-corail', 'champignon', 'buisson'], [1, 8, 13, 25, 36, 57, 70, 92, 103, 116, 122, 129, 139, 149, 155, 166, 175, 187]),
};

const niveau3: Niveau = {
  numero: 3, nom: 'Les toits de la ville', longueur: 195,
  sol: [[0, 24, 4], [27, 44, 6], [47, 66, 5], [69, 88, 7], [91, 116, 5], [119, 140, 6], [143, 162, 4], [165, 195, 5]],
  plateformes: [[53, 59, 8], [96, 101, 8], [103, 109, 10]],
  etincelles: [[33, 8], [56, 10], [106, 12]],
  depart: 4, pointDeControle: 93, sortie: 184,
  creatures: [{ x: 19, de: 15, a: 21 }, { x: 62, de: 58, a: 64 }, { x: 84, de: 80, a: 86 }, { x: 113, de: 111, a: 114 }, { x: 134, de: 128, a: 138 }, { x: 159, de: 156, a: 160 }],
  pics: [[39, 2], [74, 2], [123, 1], [150, 2]],
  stalactites: [[105, 10, 128], [107, 10]],
  messages: [meme(4, 'Quelle vue ! De toit en toit, jusqu\'à la porte.'), meme(21, 'Des petits trous : cours et saute !'), meme(35, 'Encore de la glace, saute !'), meme(94, 'Une étincelle brille tout en haut.'), meme(166, 'Plus qu\'un toit !')],
  indice: 'Cours, puis saute juste avant le bord du toit.',
  decor: suite(['cheminee', 'lucarne', 'cheminee', 'lampadaire', 'lucarne'], [1, 9, 23, 30, 48, 65, 71, 79, 92, 100, 115, 120, 131, 144, 155, 166, 172, 178, 191]),
};

const niveau4: Niveau = {
  numero: 4, nom: 'L\'atelier des horloges', longueur: 195,
  sol: [[0, 32, 3], [48, 80, 3], [98, 150, 3], [153, 195, 4]],
  plateformes: [[56, 62, 6], [64, 70, 8], [116, 122, 6]],
  mobiles: [[33, 4, 9], [81, 4, 11]],
  etincelles: [[21, 5], [67, 10], [119, 8]],
  depart: 4, pointDeControle: 74, sortie: 186,
  creatures: [{ type: 'reveil', x: 27, de: 24, a: 30 }, { type: 'reveil', x: 60, de: 55, a: 65 }, { type: 'reveil', x: 125, de: 122, a: 128 }, { type: 'reveil', x: 146, de: 142, a: 148 }, { type: 'reveil', x: 175, de: 170, a: 178 }],
  pics: [[137, 2]], stalactites: [],
  jets: [[14, 0], [52, 1200], [106, 0], [112, 1700], [132, 800], [160, 0], [166, 1700]],
  messages: [meme(4, 'Bienvenue à l\'atelier des horloges !'), meme(9, 'De la vapeur ! Attends qu\'elle s\'arrête.'), meme(28, 'Attends la plateforme, puis monte dessus.'), meme(78, 'Encore une : prends ton temps.'), meme(101, 'Un jet, puis l\'autre. Rien ne presse.'), meme(171, 'La porte est toute proche.')],
  indice: 'Attends que la plateforme revienne tout près avant de sauter.',
  decor: suite(['tube', 'engrenage', 'rampe', 'tube', 'rampe', 'engrenage'], [1, 8, 18, 30, 50, 58, 72, 79, 100, 109, 118, 129, 144, 155, 163, 172, 180, 192]),
};

const niveau5: Niveau = {
  numero: 5, nom: 'Le ciel étoilé', longueur: 200,
  sol: [[0, 16, 4], [64, 84, 5], [140, 200, 5]],
  plateformes: [[18, 26, 5], [29, 36, 6], [47, 56, 9], [57, 63, 7], [87, 94, 7], [97, 103, 9], [115, 121, 11], [123, 129, 9], [131, 138, 7]],
  rebonds: [[39, 5], [105, 7]],
  etincelles: [[42, 11], [100, 11], [108, 14]],
  depart: 4, pointDeControle: 70, sortie: 189,
  creatures: [{ type: 'nuage', x: 79, de: 75, a: 82 }, { type: 'nuage', x: 152, de: 147, a: 155 }, { type: 'nuage', x: 172, de: 166, a: 178 }],
  pics: [[160, 2]], stalactites: [],
  messages: [meme(4, 'Le ciel étoilé ! Marche sur les nuages.'), meme(32, 'Le nuage turquoise fait rebondir. Essaie !'), meme(80, 'Un nuage boudeur… Lance une boule de neige.'), meme(98, 'Rebondis pour attraper l\'étincelle !'), meme(161, 'La porte dorée brille au loin.')],
  indice: 'Le nuage turquoise te lance très haut : dirige-toi pendant le vol.',
  decor: suite(['etoile-pied', 'volute', 'volute'], [1, 11, 15, 66, 74, 83, 142, 146, 157, 165, 170, 176, 182, 197]),
};

const niveau6: Niveau = {
  numero: 6, nom: 'La place du réveillon', longueur: 205,
  sol: [[0, 28, 3], [31, 58, 3], [74, 104, 4], [114, 146, 3], [149, 205, 3]],
  plateformes: [[36, 42, 6], [44, 51, 8], [84, 91, 7], [126, 133, 6]],
  mobiles: [[59, 4, 9]], rebonds: [[106, 3]], blocs: [[161, 2]],
  etincelles: [[47, 10], [109, 9], [129, 8]],
  depart: 4, pointDeControle: 78, sortie: 196,
  creatures: [{ x: 13, de: 10, a: 15 }, { x: 54, de: 51, a: 56 }, { x: 89, de: 85, a: 91 }, { type: 'lanterne', x: 122, de: 117, a: 125 }, { type: 'nuage', x: 155, de: 151, a: 159 }, { x: 184, de: 180, a: 188 }],
  pics: [[20, 2], [95, 2], [172, 2]], stalactites: [[48, 8, 128]], jets: [[139, 0]],
  messages: [meme(4, 'Toute la ville fait la fête !'), meme(52, 'La nacelle arrive, attends-la.'), meme(100, 'Un nuage à rebond. Saute dessus !'), meme(134, 'La machine à chocolat fume : patience.'), meme(174, 'Écoute… on compte sur toi !')],
  indice: 'Pas de précipitation : regarde le mouvement, puis lance-toi.',
  decor: [...suite(['panneau', 'fille', 'ballons', 'gars', 'lampadaire', 'cadeau'], [1, 7, 17, 25, 33, 40, 75, 82, 99, 103, 115, 135, 144, 150, 166, 170, 177]), { type: 'gars', x: 190 }, { type: 'fille', x: 201 }],
};

const niveau7: Niveau = {
  numero: 7, nom: 'La porte de 2027', longueur: 162,
  sol: [[0, 26, 3], [29, 44, 4], [47, 62, 5], [65, 162, 3]],
  plateformes: [[51, 58, 8], [71, 78, 6]],
  etincelles: [[36, 8], [54, 10], [74, 8]],
  depart: 4, pointDeControle: 68, sortie: 140,
  creatures: [{ x: 19, de: 14, a: 23 }, { x: 57, de: 52, a: 60 }, { x: 93, de: 88, a: 98 }, { x: 113, de: 109, a: 117 }],
  pics: [[35, 1], [83, 2], [104, 2]], stalactites: [],
  messages: [meme(4, 'La porte de 2027 ! Trois dernières étincelles.'), meme(64, 'Courage, l\'horloge géante est tout près.'), meme(121, 'Luma : Te voilà, Piko ! Approche de l\'horloge.')],
  indice: 'Cours, puis saute juste avant le bord.',
  decor: suite(['balustrade', 'lampadaire', 'balustrade', 'cadeau'], [1, 9, 24, 31, 48, 61, 66, 80, 101, 107, 120, 126, 154, 159]),
};

export const NIVEAUX: readonly Niveau[] = [niveau1, niveau2, niveau3, niveau4, niveau5, niveau6, niveau7];
/** Fragment gagné à chaque niveau ; le nom évite de compter sur la couleur seule. */
export const FRAGMENTS = ['rouge', 'orange', 'jaune', 'vert', 'cyan', 'violet', 'doré'] as const;
/** Pics adaptés à l'univers ; les autres niveaux gardent la glace. */
export const PICS: Record<number, string> = { 2: 'pics-2', 4: 'pics-4', 5: 'pics-5' };
