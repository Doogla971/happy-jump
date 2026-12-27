# HAPPY JUMP, édition Nouvel An 2027

Petit jeu de plateforme rétro en français, par Doogla (Digital Médiation). Piko et son robot Tic traversent sept univers, réunissent sept fragments et ouvrent la porte de 2027. Le jeu fonctionne dans le navigateur, sur ordinateur, tablette et téléphone, sans compte, sans publicité et sans cookie. Le site en ligne compte les parties de façon anonyme.

Phaser 4, TypeScript et Vite.

## Lancer
Node 22 ou plus récent, puis :

    npm install
    npm run dev        # jeu en local, avec rechargement automatique
    npm run build      # version à publier, dans dist/
    npm test           # règles du jeu et tracé des sept niveaux
    npm run test:jeu   # parties jouées dans Chrome (après npm run build)

## Commandes
Flèches, Q/D ou A/D pour avancer ; Espace, flèche haut, Z ou W pour sauter ; X ou F pour lancer une boule de neige ; Échap ou P pour la pause. Sur écran tactile : quatre boutons (gauche, droite, tir, saut).

## Règles
Trois étincelles par niveau ouvrent la sortie et donnent un fragment. Il n'y a pas de vies : un piège ramène un peu en arrière, un trou ramène au lampadaire. Après deux échecs au même endroit, Tic donne un indice ; après quatre, il propose de l'aide. La progression est gardée dans le navigateur.

## Effacer la sauvegarde
Bouton « Repartir de zéro » sur l'accueil, ou `localStorage.removeItem('happy-jump-2027')` dans la console du navigateur.

## Publier
Le site est hébergé par Netlify : https://happy2027.digitalmediation.fr (projet happy-jump-2027, DNS chez OVH). `netlify.toml` lui dit de tester, de construire et de publier `dist/`. Le site n'est pas encore relié à ce dépôt : un envoi sur `main` lance les tests sur GitHub (`.github/workflows/tests.yml`), sans mettre le site à jour. Pour l'automatiser, relier le dépôt dans les réglages du projet Netlify. Garder le badge « Powered by Netlify » désactivé : il couvre les boutons du bas.

## Compteur
`netlify/functions/partie.mts` ajoute une partie, `netlify/functions/compteur.mts` affiche le total à l'adresse `/compteur`, protégée par la variable Netlify `COMPTEUR_CODE`. Seuls des nombres par jour sont enregistrés (Netlify Blobs). « Joueurs » compte les appareils qui commencent sans partie enregistrée. Une version construite ailleurs que sur Netlify ne compte rien.

## Organisation
`src/levels` niveaux, `src/game` moteur de jeu, `src/core` règles, `src/ui` et `src/style.css` interface, `src/audio` musique et sons, `src/assets` images, `motion` sources des deux vidéos, `tools/art` scripts qui fabriquent les images, `docs` décisions, tests et licences.
