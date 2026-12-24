import type { Niveau } from './types';

export const niveau1: Niveau = {
  numero: 1, nom: 'Le village de décembre', longueur: 170,
  sol: [[0, 30, 3], [30, 42, 4], [45, 70, 3], [70, 82, 5], [85, 109, 3], [112, 126, 4], [126, 170, 3]],
  plateformes: [[34, 40, 7], [95, 101, 6], [103, 109, 8], [115, 121, 7]],
  etincelles: [[37, 9], [76, 7], [106, 10]],
  depart: 4, pointDeControle: 88, sortie: 160,
  creatures: [{ x: 26, de: 23, a: 27 }, { x: 61, de: 57, a: 63 }, { x: 99, de: 96, a: 100 }, { x: 134, de: 130, a: 136 }],
  pics: [[51, 2], [78, 1], [118, 2], [144, 2]],
  stalactites: [[104, 8, 128], [106, 8]],
  messages: [
    { x: 4, clavier: 'Avance avec les flèches, ou Q et D.', tactile: 'Avance avec les flèches en bas à gauche.' },
    { x: 13, clavier: 'Un bonhomme grognon ! Tire avec X ou F : deux boules suffisent.', tactile: 'Un bonhomme grognon ! Tire avec le bouton turquoise : deux boules suffisent.' },
    { x: 24, clavier: 'Saute avec Espace ou la flèche haut.', tactile: 'Saute avec le bouton rouge.' },
    { x: 31, clavier: 'Attrape les trois étincelles !', tactile: 'Attrape les trois étincelles !' },
    { x: 41, clavier: 'Un petit trou ! Cours et saute.', tactile: 'Un petit trou ! Cours et saute.' },
    { x: 45, clavier: 'Des pics de glace ! Saute par-dessus.', tactile: 'Des pics de glace ! Saute par-dessus.' },
    { x: 93, clavier: 'Grimpe : la dernière étincelle est là-haut.', tactile: 'Grimpe : la dernière étincelle est là-haut.' },
    { x: 148, clavier: 'La porte est tout près !', tactile: 'La porte est tout près !' },
  ],
  indice: 'Cours, puis saute juste avant le bord. Garde le saut appuyé pour aller plus haut.',
  decor: [
    { type: 'barriere', x: 1 }, { type: 'sapin', x: 9 }, { type: 'lampadaire', x: 15 }, 
    { type: 'sapin', x: 48 }, { type: 'barriere', x: 55 }, { type: 'lampadaire', x: 58 }, { type: 'cadeau', x: 64 }, { type: 'cadeau', x: 65 },
    { type: 'sapin', x: 73 }, { type: 'barriere', x: 91 }, { type: 'sapin', x: 105 },
    { type: 'lampadaire', x: 123 }, { type: 'sapin', x: 129 }, { type: 'barriere', x: 141 }, { type: 'sapin', x: 147 },
    { type: 'lampadaire', x: 153 }, { type: 'cadeau', x: 156 }, { type: 'cadeau', x: 164 }, { type: 'sapin', x: 167 },
  ],
};
