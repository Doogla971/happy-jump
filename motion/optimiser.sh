#!/bin/sh
# Réduit les rendus (1920 x 1080) à 960 x 540 sans lissage : deux pixels par pixel d'art, lisible partout et léger.
set -e; cd "$(dirname "$0")"; mkdir -p ../public/videos
reduire() { ffmpeg -y -loglevel error -i rendus/$1.mp4 -vf "scale=960:540:flags=neighbor,format=yuv420p" -c:v libx264 -preset slow -crf $3 -profile:v high -c:a aac -b:a 112k -movflags +faststart ../public/videos/$2.mp4; }
reduire intro intro 23
reduire voeux finale 26
