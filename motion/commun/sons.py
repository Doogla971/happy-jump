"""Musique et effets originaux de l'introduction, synthétisés ici. Usage : python3 commun/sons.py (dans motion/)"""
import wave
import numpy as np
SR = 44100
f = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(b, m, t, d, v, forme="carre", vers=None):
    n = int(d * SR); x = np.arange(n) / SR; fr = f(m) if vers is None else f(m) * (f(vers) / f(m)) ** (x / d)
    ph = np.cumsum(np.broadcast_to(fr, n)) / SR
    s = np.sign(np.sin(2 * np.pi * ph)) * .6 if forme == "carre" else 2 * np.abs(2 * (ph % 1) - 1) - 1
    i = int(t * SR); s = s * v * np.minimum(1, x / .006) * np.exp(-3.2 * x / d); k = min(n, len(b) - i); b[i:i + k] += s[:k]
def souffle(b, t, d, v, r):
    n = int(d * SR); s = np.diff(r.uniform(-1, 1, n + 1)) * v * np.exp(-5 * np.arange(n) / n); i = int(t * SR); k = min(n, len(b) - i); b[i:i + k] += s[:k]
def ecrire(b, nom, fin):
    n = int(fin * SR); b[-n:] *= np.linspace(1, 0, n); b = b / np.abs(b).max() * .62
    w = wave.open(nom, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b * 32767).astype("<i2").tobytes()); w.close()
r = np.random.default_rng(2027)
b = np.zeros(int(6 * SR))                      # introduction
for i in range(4): note(b, 84 if i % 2 else 79, .1 + i * .3, .07, .5, "tri"); souffle(b, .1 + i * .3, .03, .2, r)
note(b, 60, 1.3, .5, .6, "tri", 43)
for i in range(7): note(b, 91 - 2 * i, 1.55 + i * .13, .3, .28, vers=79 - 2 * i); souffle(b, 1.55 + i * .13, .15, .08, r)
for m, t in [(72, 2.95), (76, 3.08), (79, 3.21), (84, 3.34), (79, 3.6), (84, 3.73), (88, 3.86), (91, 4.12), (96, 4.38)]: note(b, m, t, .5, .32); note(b, m - 12, t, .5, .4, "tri")
for m in (48, 55, 60, 64): note(b, m, 4.38, 1.2, .3, "tri")
ecrire(b, "intro/assets/audio/intro.wav", .5)
