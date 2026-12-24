"""Musique de la cinématique de vœux (50 s) : composition originale. Usage : python3 commun/voeux.py (dans motion/)"""
import wave
import numpy as np
SR = 44100; FIN = 50.0; r = np.random.default_rng(2027); b = np.zeros(int((FIN + 1) * SR)); echo = np.zeros_like(b)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(m, t, d, v, forme="doux", e=.35):
    n = int(d * SR); x = np.arange(n) / SR; p = 2 * np.pi * f(m) * x
    if forme == "carre": s = np.sign(np.sin(p)) * .5
    elif forme == "doux": s = np.sin(p) + np.sin(3 * p) / 4 + np.sin(5 * p) / 11
    elif forme == "nappe": s = (np.sin(p * 1.002) + np.sin(p * .998)) * .5 + np.sin(2 * p) * .12
    else: s = np.sin(p) - np.sin(3 * p) / 9
    env = np.minimum(1, x / (.35 if forme == "nappe" else .008)) * (np.minimum(1, (d - x) / .4) if forme == "nappe" else np.exp(-2.8 * x / d) * np.minimum(1, (d - x) / .02))
    i = int(t * SR); k = min(n, len(b) - i); s = (s * env * v)[:k]; b[i:i + k] += s; echo[i:i + k] += s * e
def souffle(t, d, v, montee=False):
    n = int(d * SR); s = np.diff(r.uniform(-1, 1, n + 1)) * v; u = np.arange(n) / n; s *= u ** 2 if montee else np.exp(-5 * u); i = int(t * SR); b[i:i + n] += s
# 1. L'horloge : nappe, sept notes, tic-tac.
for m in (48, 55, 60): note(m, 0, 6.6, .11, "nappe")
for i, m in enumerate((67, 69, 71, 74, 76, 79, 84)): t = 1.8 + i * .55; note(m, t, 1.1, .3, "doux", .7); note(m + 12, t + .06, .8, .12, "tri", .7)
for i in range(3): t = 6.4 + i * 1.2; note(60 + 2 * i, t, .7, .34, "carre", .5); note(36 + 2 * i, t, 1.1, .5, "tri"); souffle(t + .6, .04, .2)
# 2. 2026 devient 2027, la porte s'ouvre.
for i in range(10): note(60 + [0, 4, 7, 12][i % 4] + 12 * (i // 4), 10.6 + i * .08, .35, .14, "tri", .6)
for m in (36, 48, 60, 64, 67, 72): note(m, 11.4, 3.6, .15, "nappe"); note(m, 11.4, 1.6, .16)
for i, m in enumerate((72, 76, 79, 84, 88, 91)): note(m, 11.4 + i * .2, .9, .2, "doux", .6)
souffle(12.8, 2.1, .07, True)
# 3. Le thème, une croche toutes les 0,2 s, à partir de 15 s.
C = .2; B = 1.6
def fond(k, accord, basse, v, fete):
    t = 15 + k * B
    for m in accord: note(m, t, B + .3, .055 * v, "nappe")
    for i in range(8):
        note(accord[[0, 1, 2, 1, 2, 1, 0, 1][i]] + 12, t + i * C, .35, .10 * v, "tri", .5)
        if fete and i % 2 == 0: note(basse + (7 if i % 4 else 0), t + i * C, .38, .34, "tri", 0)
        if fete and i % 2: souffle(t + i * C, .05, .08)
    if not fete: note(basse, t, 1.5, .3, "tri", 0)
A = {"C": ([60, 64, 67], 48), "a": ([57, 60, 64], 45), "F": ([57, 60, 65], 41), "G": ([59, 62, 67], 43), "e": ([59, 64, 67], 40), "d": ([57, 62, 65], 38)}
for k, a in enumerate("CFGC" + "aFCG" + "a" + "FCGC" + "FeFG" + "CFG"): fond(k, *A[a], 1 if k < 4 or k > 16 else .85, k < 4 or k > 16)
def chant(k, notes, v, forme):
    for i, m in enumerate(notes):
        if m: d = next((j for j in range(1, 9) if i + j >= len(notes) or notes[i + j]), 1); note(m, 15 + k * B + i * C, d * C + .2, v, forme, .6)
chant(0, [76, 0, 79, 81, 84, 0, 81, 79, 77, 0, 81, 84, 86, 0, 84, 81, 79, 0, 83, 86, 88, 0, 86, 83, 84, 0, 0, 0, 0, 0, 0, 0], .2, "carre")
chant(4, [72, 0, 0, 71, 72, 0, 76, 0, 77, 0, 0, 76, 74, 0, 72, 0, 76, 0, 0, 74, 72, 0, 67, 0, 71, 0, 72, 0, 74, 0, 0, 0, 72, 0, 0, 0, 69, 0, 71, 0], .25, "doux")
chant(9, [69, 0, 72, 0, 77, 0, 76, 0, 79, 0, 0, 76, 72, 0, 76, 0, 74, 0, 71, 0, 74, 0, 79, 0, 76, 0, 0, 0, 0, 0, 72, 74], .26, "doux")
chant(13, [77, 0, 0, 76, 77, 0, 81, 0, 79, 0, 0, 76, 71, 0, 76, 0, 77, 0, 81, 0, 84, 0, 83, 81, 79, 0, 81, 0, 83, 0, 86, 0], .28, "doux")
chant(17, [88, 0, 84, 79, 84, 0, 88, 0, 89, 0, 86, 81, 86, 0, 89, 0, 91, 0, 86, 83, 86, 0, 91, 95], .2, "carre")
for m in (36, 48, 60, 64, 67, 72, 76, 84, 96): note(m, 47, 3, .1, "nappe"); note(m, 47, 2.6, .14, "doux", .6)
for t in (15.4, 16.4, 17.3, 18.4, 19.5, 20.4, 42.8, 43.9, 45, 46, 47.1, 48): souffle(t, .6, .07)
for i, g in ((.3, .5), (.6, .28), (.9, .14)): n = int(i * SR); b[n:] += echo[:-n] * g
b = b[:int(FIN * SR)]; n = int(1.2 * SR); b[-n:] *= np.linspace(1, 0, n); b = np.tanh(b / np.abs(b).max() * 1.6); b *= .48 / np.abs(b).max()
w = wave.open("voeux/assets/audio/voeux.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b * 32767).astype("<i2").tobytes()); w.close()
