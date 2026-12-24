# Tests du 23 décembre 2026
Toutes les parties sont jouées par un pilote automatique, avec de vraies touches ou de vrais appuis, dans Google Chrome sous Linux.

| Test | Résultat |
|---|---|
| Règles et tracé des sept niveaux (`npm test`, 22 tests) | réussi |
| Niveau 1 : clavier, tactile portrait, départ en paysage, chutes, aide, pics, stalactites, porte fermée | réussi |
| Chaque niveau séparément : trois étincelles, fragment, niveau suivant | réussi au clavier (1 à 7) |
| Partie complète, niveaux 1 à 7 d'affilée, au clavier (3 min 15 environ, avant la nouvelle fin) | réussie, 1 retour en arrière |
| Partie complète, niveaux 1 à 7 d'affilée, au tactile en portrait | réussie, 2 retours en arrière |
| Introduction et finale : lecture, passage, son coupé, vidéo absente, mouvements réduits | réussi |
| Victoire, partage par copie du lien, carte, remise à zéro avec confirmation | réussi |
| Mise en page : 1280 × 720, 390 × 844, 844 × 390, 360 × 640, 820 × 1180 | vérifiée |

Le 24 décembre, la nouvelle finale de 50 secondes a été rejouée : fin du niveau 7, lecture complète, bouton « Passer », message, trois boutons, son coupé, mouvements réduits (réussi) ; lecture et boutons vérifiés aussi en 390 × 844 et 844 × 390 tactiles.

## Non testé
Safari et iPhone, Firefox, téléphones réels, lecteur d'écran, partage natif du téléphone, partie complète en paysage tactile, et durée réelle pour un joueur humain. Le pilote met 21 à 43 s par niveau sans hésiter ; un joueur mettra plus longtemps.
