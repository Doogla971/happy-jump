#!/bin/sh
# Recopie dans les deux projets HyperFrames les images du jeu, les polices, les sons et les outils partagés.
set -e; cd "$(dirname "$0")"
for p in intro voeux; do mkdir -p $p/assets/fonts $p/assets/audio; cp ../node_modules/gsap/dist/gsap.min.js commun/outils.js commun/style.css $p/assets/; cp ../tools/art/fonts/*.ttf $p/assets/fonts/; done
for i in ciel-1 loin-1 milieu-1 horloge an-2026 piko tic lampadaire sapin fragment-1 fragment-2 fragment-3 fragment-4 fragment-5 fragment-6 fragment-7; do cp ../src/assets/$i.png intro/assets/; done
for i in ciel-7 loin-7 milieu-7 ciel-6 loin-6 milieu-6 ciel-1 loin-1 milieu-1 ciel-4 loin-4 milieu-4 ciel-5 loin-5 milieu-5 horloge an-2026 an-2027 compte-1 compte-2 compte-3 piko tic luma fille gars ballons bonhomme pics etincelle rebond sapin lampadaire barriere cadeau engrenage tube balustrade fragment-1 fragment-2 fragment-3 fragment-4 fragment-5 fragment-6 fragment-7; do cp ../src/assets/$i.png voeux/assets/; done
python3 commun/sons.py
python3 commun/voeux.py
python3 commun/sol.py
