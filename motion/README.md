# Séquences vidéo
Deux projets HyperFrames : `intro/` (6 s) et `voeux/` (cinématique finale, 50 s). Ils réutilisent les images du jeu et une musique synthétisée par `commun/sons.py` et `commun/voeux.py`.

    npm install                                            # à la racine du jeu
    sh motion/preparer.sh                                  # images, polices, sons (Python 3, numpy, Pillow)
    cd motion/intro && npm run render -- -o ../rendus/intro.mp4
    cd ../voeux && npm run render -- -o ../rendus/voeux.mp4
    cd .. && sh optimiser.sh                               # FFmpeg, écrit public/videos/

Le jeu ne dépend pas d'HyperFrames : il lit seulement les deux MP4 et sait s'en passer (texte pour l'introduction, animation jouée par le moteur pour la finale).
