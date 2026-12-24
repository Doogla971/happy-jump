"""Décors, tuiles et objets des niveaux 2 à 7 (pixel art 1x, sans lissage), d'après les planches validées.
Usage : python3 univers.py spr.pkl planche-2.png dossier_sortie"""
import sys, random, pickle, math
from PIL import Image, ImageDraw
import numpy as np
S = pickle.load(open(sys.argv[1], 'rb')); PLANCHE2 = sys.argv[2]; OUT = sys.argv[3] + '/'
O, G = S['O'], S['G']
def H(s): return tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
def neuf(w, h): return Image.new('RGBA', (w, h))
def melange(a, b, t): return tuple(int(x + (y - x) * t) for x, y in zip(H(a), H(b)))
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
def degrade(w, h, coul):
    cs = np.array([H(c) for c in coul], float); yy, xx = np.mgrid[0:h, 0:w]
    i = np.minimum(len(cs) - 1, (yy / h * (len(cs) - 1) + BAYER[yy % 4, xx % 4]).astype(int)); return Image.fromarray(cs[i].astype(np.uint8)).convert('RGBA')
def sauver(im, nom, n=64):
    a = np.asarray(im.convert('RGBA')); q = Image.fromarray(a[..., :3]).quantize(n, method=0, dither=0).convert('RGB')
    if a[..., 3].min() == 255: q.quantize(n, dither=0).save(OUT + nom + '.png', optimize=True); return
    Image.fromarray(np.dstack([np.asarray(q), np.where(a[..., 3] > 100, 255, 0).astype(np.uint8)])).save(OUT + nom + '.png', optimize=True)
def etoiles(d, w, h, n, coul):
    for _ in range(n):
        x, y = random.randrange(w), random.randrange(h); d.point((x, y), random.choice(coul))
        if random.random() < .12:
            for q in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)): d.point(q, coul[-1])
def boules(im, cercles, pal, bruit=.10, graine=1):
    """Volumes ronds (nuages, feuillages) : éclairage en haut à gauche, aplats de couleurs."""
    a = np.asarray(im).copy(); h, w = a.shape[:2]; rng = np.random.default_rng(graine); cs = np.array([H(c) for c in pal])
    for cx, cy, rx, ry in cercles:
        x0, x1, y0, y1 = max(0, int(cx - rx)), min(w, int(cx + rx) + 1), max(0, int(cy - ry)), min(h, int(cy + ry) + 1)
        if x0 >= x1 or y0 >= y1: continue
        yy, xx = np.mgrid[y0:y1, x0:x1]; u, v = (xx - cx) / rx, (yy - cy) / ry; r = u * u + v * v
        l = np.clip(.52 - .22 * u - .5 * v + (rng.random(r.shape) - .5) * bruit * 2, 0, .999); m = r <= 1
        a[y0:y1, x0:x1][m] = np.dstack([cs[(l * len(cs)).astype(int)], np.full(r.shape, 255)])[m]
    return Image.fromarray(a.astype(np.uint8))
def amas(cx, base, w, h, n=9):
    """Nuage ou buisson : grosses boules au centre, petites sur les bords, la crête en premier."""
    c = []; n = max(5, int(w / h * 3.2))
    for i in range(n):
        t = (i + .5) / n * 2 - 1; k = 1 - t * t; r = h * (.17 + .15 * k) * random.uniform(.85, 1.2)
        c.append((cx + t * (w / 2 - r), base - h * .30 - k * h * .42 + random.uniform(-.05, .05) * h, r * 1.12, r))
        c.append((cx + (t + random.uniform(-.5, .5) / n) * (w / 2 - r) * 1.0, base - h * .24 - k * h * .16, r * 1.2, r * 1.05))
    return sorted(c, key=lambda q: q[1])
def fenetre(d, x, y, w=7, h=10, allume=True, cadre='#3a2233'):
    d.rectangle((x - 1, y - 1, x + w, y + h), cadre); d.rectangle((x, y, x + w - 1, y + h - 1), '#ffb84a' if allume else '#2b3a6b')
    if allume: d.rectangle((x + 1, y + 1, x + w - 2, y + h // 2), '#ffe08a')
    d.line((x + w // 2, y, x + w // 2, y + h - 1), cadre)
def neige(d, x0, x1, y, e=3, c=('#EAF6FF', '#c4d2ff', '#8b97e0')):
    for x in range(int(x0), int(x1) + 1):
        L = e + int(1.6 * math.sin(x * .9) + 1.2 * math.sin(x * .37)); d.line((x, y - 1, x, y + L), c[1]); d.line((x, y - 2, x, y), c[0]); d.point((x, y + L), c[2])
def fanions(d, x0, y0, x1, y1, s, lampes=False):
    for x in range(int(x0), int(x1) + 1):
        t = (x - x0) / (x1 - x0); y = round(y0 + (y1 - y0) * t + s * 4 * t * (1 - t)); d.point((x, y), '#4a3a5c')
        k = (x - int(x0)) % 11; c = ['#FF6B6B', '#FFD166', '#5DE2D0', '#9B87F5'][((x - int(x0)) // 11) % 4]
        if lampes:
            if k == 5: d.rectangle((x - 1, y + 1, x + 1, y + 3), '#FFD166'); d.point((x, y + 1), '#fff7dd')
        elif 2 <= k <= 8: d.line((x, y + 1, x, y + 7 - abs(k - 5) * 2), c)
def feu(d, cx, cy, r, c):
    for i in range(16):
        a = i * math.pi / 8
        for k in range(3, r, 3):
            x, y = cx + math.cos(a) * k, cy + math.sin(a) * k + (k / r) ** 2 * 4; d.point((x, y), c if k < r * .75 else '#fff7dd')
            if k > r * .5: d.point((x + 1, y), c)
def voile(im, coul, haut, bas):
    a = np.asarray(im).astype(float).copy(); f = np.linspace(haut, bas, a.shape[0])[:, None, None]; a[..., :3] = a[..., :3] * (1 - f) + np.array(H(coul)) * f; return Image.fromarray(a.astype(np.uint8))

# ---------------------------------------------------------------- tuiles
def motif(nom, dessus, graine):
    random.seed(graine); t = neuf(16, 16); d = ImageDraw.Draw(t); rec = d.rectangle
    if nom == 'foret':
        rec((0, 0, 15, 15), '#4a2c2a')
        for _ in range(9): x, y = random.randrange(15), random.randrange(15); rec((x, y, x + random.randrange(1, 4), y + 1), random.choice(['#5f3a30', '#3a2126', '#6f4836']))
        d.line((3, 0, 3, 15), '#3a2126'); d.line((11, 0, 11, 15), '#3a2126')
        if dessus:
            for x in range(16): L = 5 + int(2 * math.sin(x * math.pi / 8) + 1.6 * math.sin(x * math.pi / 4 + graine)); d.line((x, 0, x, L), '#1f7a68'); d.line((x, 0, x, 2), '#5fcf9c' if x % 3 else '#a5efbf'); d.point((x, L), '#145249')
    elif nom == 'toits':
        rec((0, 0, 15, 15), '#232a52')
        for r in range(4):
            for c in range(-1, 4): x = c * 6 + (3 if r % 2 else 0); rec((x, r * 4, x + 4, r * 4 + 2), random.choice(['#33407a', '#2c376c', '#3b4a88'])); d.line((x, r * 4 + 3, x + 5, r * 4 + 3), '#1a2044')
    elif nom == 'atelier':
        rec((0, 0, 15, 15), '#3f2a24'); rec((1, 1, 14, 14), '#5a3b2b'); d.line((1, 1, 14, 1), '#7a5236'); d.line((1, 14, 14, 14), '#2c1d1c')
        if graine % 2: d.line((2, 13, 13, 2), '#7a5236', 2)
        else: d.ellipse((4, 4, 11, 11), '#2c1d1c'); d.ellipse((6, 6, 9, 9), '#a8743a')
        if dessus: rec((0, 0, 15, 6), '#b57a35'); d.line((0, 0, 15, 0), '#ffe08a'); d.line((0, 1, 15, 1), '#e0a94f'); d.line((0, 6, 15, 6), '#5b3320'); rec((3, 3, 4, 4), '#ffe08a'); rec((11, 3, 12, 4), '#ffe08a'); d.line((15, 1, 15, 6), '#7a4a26')
    elif nom == 'ciel':
        for y in range(16):
            for x in range(16): v = math.sin((x + graine * 5) * .8) + math.sin((y + graine * 3) * .7 + x * .4); t.putpixel((x, y), H('#8d74d8' if v > .5 else '#7a61c8' if v > -.7 else '#6a52b6') + (255,))
        if dessus:
            for x in range(16): L = 6 + int(2.2 * abs(math.sin(x * math.pi / 8 + graine))); d.line((x, 0, x, L), '#c9b4ff'); d.line((x, 0, x, 2 + (x % 8 in (2, 3, 4, 5))), '#fbe9ff'); d.point((x, L), '#a78cf0')
    elif nom in ('place', 'porte'):
        a = ('#6b608f', '#75699a', '#5f5583') if nom == 'place' else ('#8a6f86', '#957a8d', '#7c627c'); rec((0, 0, 15, 15), '#3a3157' if nom == 'place' else '#4a3450')
        for r in range(2):
            for c in range(-1, 2): x = c * 10 + (5 if r else 0) - 1; y = r * 8; rec((x + 1, y + 1, x + 9, y + 7), random.choice(a)); d.line((x + 1, y + 1, x + 8, y + 1), '#a294c8' if nom == 'place' else '#e0b98a')
    if dessus and nom in ('toits', 'place', 'porte'):
        for x in range(16): L = 5 + int(2 * math.sin(x * math.pi / 8) + 1.5 * math.sin(x * math.pi / 4 + graine)); d.line((x, 0, x, L), '#c4d2ff'); d.line((x, 0, x, 2), '#EAF6FF'); d.point((x, L), '#8b97e0')
    return t
BORDS = {'foret': (('#8fe3b0', '#1f7a68'), ('#8a5a3c', '#4a2c2a', '#c98f62')), 'toits': (('#EAF6FF', '#c4d2ff'), ('#9a4a42', '#5b2d33', '#d07a5e')),
         'atelier': (('#ffe08a', '#e0a94f'), ('#a86f30', '#5b3320', '#ffe08a')), 'ciel': (('#fbe9ff', '#d8c2ff'), ('#a78cf0', '#7a61c8', '#d8c2ff')),
         'place': (('#EAF6FF', '#c4d2ff'), ('#6b608f', '#3a3157', '#a294c8')), 'porte': (('#EAF6FF', '#c4d2ff'), ('#c08a4a', '#7a4a3a', '#ffe08a'))}
def planche(k, n, b):
    t = neuf(16, 16); d = ImageDraw.Draw(t); a, z = (1 if k == 0 else 0), (14 if k == 2 else 15); d.rectangle((a, 4, z, 11), b[0]); d.line((a, 11, z, 11), b[1]); d.line((a, 7, z, 7), b[1])
    for q in (4, 12): d.point((q, 9), b[2]); d.point((q, 5), b[2])
    for x in range(a, z + 1): L = 4 + (x * 7 % 5 == 0) * 2 + (x * 5 % 7 == 0); d.line((x, 0, x, L), n[1]); d.line((x, 0, x, 2), n[0])
    return t
def bloc(nom, k):
    t = neuf(16, 16); d = ImageDraw.Draw(t)
    if nom == 'foret':
        d.rectangle((0, 2, 15, 15), '#7a4a30'); d.line((0, 2, 15, 2), '#c98f62'); d.line((0, 6, 15, 6), '#5b3526'); d.line((0, 11, 15, 11), '#5b3526'); d.line((0, 15, 15, 15), '#3a2126')
        if k == 0: d.ellipse((0, 2, 8, 15), '#d9a878'); d.ellipse((2, 5, 6, 12), '#a86a44'); d.point((4, 8), '#5b3526')
        for x in range(9 if k == 0 else 0, 16): d.line((x, 0, x, 2 + x % 3), '#5fcf9c')
    else:
        d.rectangle((0, 3, 15, 15), '#c9434f' if k == 0 else '#2f8f8a'); d.rectangle((6, 3, 9, 15), '#FFD166'); d.line((0, 15, 15, 15), '#3a2233'); d.rectangle((0, 0, 15, 3), '#EAF6FF'); d.line((0, 4, 15, 4), '#c4d2ff')
    return t
AIDE = (('#c9fff6', '#5DE2D0'), ('#2f8f8a', '#1f5f66', '#c9fff6'))
def tuiles(n, nom):
    ts = neuf(16 * 16, 16)
    for i in range(4): ts.alpha_composite(motif(nom, True, i), (i * 16, 0)); ts.alpha_composite(motif(nom, False, i + 9), (64 + i * 16, 0))
    for k in range(3): ts.alpha_composite(planche(k, *BORDS[nom]), (128 + k * 16, 0)); ts.alpha_composite(planche(k, *AIDE), (176 + k * 16, 0))
    for k in range(2): ts.alpha_composite(bloc(nom, k), (224 + k * 16, 0))
    ts.save(OUT + f'tuiles-{n}.png', optimize=True)
for n, nom in enumerate(('foret', 'toits', 'atelier', 'ciel', 'place', 'porte'), 2): tuiles(n, nom)

LW, MW = 1200, 1700
# ---------------------------------------------------------------- 2. forêt des lanternes
random.seed(2)
c = degrade(1000, 460, ('#050d1a', '#071a2b', '#0a2a40', '#0f3f58', '#165871', '#1f7288')); d = ImageDraw.Draw(c)
for _ in range(46):
    x, w = random.randrange(1000), random.randrange(6, 20); k = melange('#0a2a40', '#165871', random.random() * .8); d.rectangle((x, 0, x + w, 460), k); d.line((x, 0, x, 460), melange('#165871', '#2a8aa0', .4))
sauver(voile(c, '#0a2a40', .25, .0), 'ciel-2')
im = neuf(LW, 460); d = ImageDraw.Draw(im)
for x in range(10, LW, 74):
    x += random.randrange(-18, 18); w = random.randrange(16, 30)
    for y in range(0, 460): e = max(0, (y - 400)) // 6; d.line((x - e, y, x + w + e, y), '#0b2436'); d.line((x - e, y, x - e + 2, y), '#1b5268')
    for _ in range(26): yy = random.randrange(460); d.line((x + random.randrange(2, w), yy, x + random.randrange(2, w), yy + 9), '#081a28')
im = boules(im, [q for x in range(0, LW, 58) for q in amas(x + random.randrange(-12, 12), 462, 70, random.randrange(34, 62), 6)], ('#0a2f3f', '#0e4250', '#14585f', '#1c7072'), .18, 2)
sauver(im, 'loin-2', 32)
im = neuf(MW, 460); d = ImageDraw.Draw(im)
troncs = [40, 330, 590, 900, 1180, 1490]
for x in troncs:
    w = random.randrange(44, 62)
    for y in range(460):
        e = int(max(0, y - 392) ** 1.5 / 14); z = int(3 * math.sin(y / 37 + x)); d.line((x - e + z, y, x + w + e + z, y), '#2a1c2c'); d.line((x - e + z, y, x - e + z + 4, y), '#4a3040'); d.line((x + w + e + z - 7, y, x + w + e + z, y), '#1b1220')
    for _ in range(60): yy = random.randrange(450); q = x + random.randrange(5, w - 8); d.line((q, yy, q + random.randrange(-1, 2), yy + random.randrange(6, 16)), random.choice(['#3a2636', '#1b1220', '#4a3040']))
def corde(x0, y0, x1, y1, s, c='#5b3a34'):
    for x in range(x0, x1 + 1): t = (x - x0) / (x1 - x0); y = round(y0 + (y1 - y0) * t + s * 4 * t * (1 - t)); d.point((x, y), c); d.point((x, y + 1), '#2a1c2c')
def lampion(x, y, k=1):
    r = 8 if k else 5; d.line((x, y - 5, x, y), '#5b3a34'); d.ellipse((x - r, y, x + r, y + r * 2 + 3), '#c2521f'); d.ellipse((x - r + 1, y + 1, x + r - 1, y + r * 2 + 2), '#ff9f45'); d.ellipse((x - r // 2, y + 3, x + r // 2, y + r * 2), '#ffe08a')
    d.rectangle((x - 4, y - 1, x + 4, y + 1), '#7a3524'); d.rectangle((x - 4, y + r * 2 + 1, x + 4, y + r * 2 + 3), '#7a3524'); d.line((x, y + r * 2 + 4, x, y + r * 2 + 10), '#FF6B6B')
for a, b in zip(troncs, troncs[1:]):
    h0, h1, s = random.randrange(210, 250), random.randrange(210, 250), random.randrange(12, 24); corde(a + 30, h0, b + 10, h1, s)
    for k, t in enumerate((.2, .42, .62, .84)): x = int(a + 30 + (b - a - 20) * t); lampion(x, round(h0 + (h1 - h0) * t + s * 4 * t * (1 - t)) + 6, k % 2)
def pont(x0, x1, y):
    for x in range(x0, x1 + 1):
        t = (x - x0) / (x1 - x0); q = round(y + 9 * 4 * t * (1 - t)); d.rectangle((x, q, x, q + 3), '#6a4434' if x % 5 else '#2a1c2c'); d.point((x, q - 12), '#5b3a34')
        if x % 10 == 0: d.line((x, q - 12, x, q), '#5b3a34')
pont(380, 590, 312); pont(1230, 1490, 306)
for x in (592, 1492):  # cabanes
    d.rectangle((x - 22, 300, x + 72, 306), '#7a4a35'); d.line((x - 22, 300, x + 72, 300), '#c98f62'); d.rectangle((x - 8, 266, x + 56, 300), '#5b3a34')
    for q in range(x - 8, x + 56, 6): d.line((q, 266, q, 300), '#43282a')
    for i in range(24): d.line((x + 24 - 18 - i, 244 + i, x + 24 + 18 + i, 244 + i), '#2f4a5c' if i % 4 else '#22384a')
    fenetre(d, x + 2, 274, 10, 13); fenetre(d, x + 34, 274, 10, 13); d.rectangle((x + 19, 276, x + 28, 299), '#a5502f')
    for q in range(x - 20, x + 72, 9): d.line((q, 288, q, 300), '#7a4a35')
    d.line((x - 20, 288, x + 70, 288), '#7a4a35')
im = boules(im, [q for x in range(-10, MW, 120) for q in amas(x + random.randrange(-20, 20), random.randrange(150, 190), 150, 70, 9)], ('#0d3b45', '#13545a', '#1c7270', '#2f9a8a'), .3, 5)
im = boules(im, [q for x in (0, 560, 860, 1420, 1690) for q in amas(x, random.randrange(180, 206), 110, 52, 8)], ('#7a2740', '#a83a4e', '#d4545c', '#ff8078'), .3, 6)
im = boules(im, [q for x in range(0, MW, 90) for q in amas(x + random.randrange(-26, 26), 464, 64, random.randrange(26, 48), 6)], ('#0d3b45', '#13545a', '#1c7270', '#2f9a8a'), .3, 7)
sauver(im, 'milieu-2')
# ---------------------------------------------------------------- 3. toits
random.seed(3)
c = degrade(1000, 460, ('#0a0d1f', '#11152B', '#141f48', '#1c2c62', '#263B70', '#3a5290', '#54649f')); d = ImageDraw.Draw(c); etoiles(d, 1000, 300, 200, ['#EAF6FF', '#9B87F5', '#8fa6de'])
for x, y, r, k in ((300, 250, 26, '#FF6B6B'), (390, 220, 34, '#FF6B6B'), (350, 292, 18, '#5DE2D0'), (610, 236, 30, '#5DE2D0'), (700, 276, 18, '#FFD166'), (120, 230, 24, '#FFD166'), (880, 226, 30, '#9B87F5'), (520, 180, 22, '#FFD166')): feu(d, x, y, r, k)
sauver(c, 'ciel-3')
def immeuble(d, x, g, w, h, mur, toit, p=.45, lum=None, neigeux=True):
    y = g - h; d.rectangle((x, y, x + w, g), mur); rh = max(7, w // 4)
    for i in range(rh): d.line((x - 1 + i // 2, y - i, x + w + 1 - i // 2, y - i), toit)
    if neigeux: d.line((x + rh // 2, y - rh, x + w - rh // 2, y - rh), '#c4d2ff'); d.line((x + rh // 2 + 1, y - rh - 1, x + w - rh // 2 - 1, y - rh - 1), '#EAF6FF'); d.line((x - 1, y, x + w + 1, y), lum or '#8b97e0')
    d.rectangle((x + w - 9, y - rh - 6, x + w - 5, y - rh), mur); d.line((x + w - 10, y - rh - 7, x + w - 4, y - rh - 7), '#c4d2ff')
    for q in range(x + 4, x + w - 5, 8):
        for r in range(y + 6, g - 6, 12):
            if random.random() < p: d.rectangle((q, r, q + 3, r + 5), '#ffb84a'); d.line((q, r, q + 3, r), '#ffe08a')
            else: d.rectangle((q, r, q + 3, r + 5), '#141b3c')
im = neuf(LW, 170); d = ImageDraw.Draw(im)
for e, (m, t, h0) in enumerate((('#1c2858', '#26356c', 84), ('#17204a', '#202d60', 52))):
    x = -10
    while x < LW: w = random.randrange(26, 54); immeuble(d, x, 170, w, h0 + random.randrange(-14, 20), m, t, .4 + e * .1, neigeux=e == 1); x += w + random.randrange(0, 5)
    if e == 0:
        for bx in (330, 930):  # dôme illuminé
            d.rectangle((bx - 34, 92, bx + 34, 130), '#7a5a48'); [d.rectangle((q, 96, q + 4, 118), '#ffb84a') for q in range(bx - 30, bx + 30, 10)]; d.rectangle((bx - 24, 74, bx + 24, 92), '#8f6a50'); [d.rectangle((q, 78, q + 3, 89), '#ffe08a') for q in range(bx - 20, bx + 20, 8)]
            for i in range(28): r = int(23 * math.sqrt(1 - ((27 - i) / 28) ** 2)); d.line((bx - r, 46 + i, bx + r, 46 + i), '#c98f4a' if i % 5 else '#8f6a50'); d.line((bx - r, 46 + i, bx - r + 4, 46 + i), '#ffe08a')
            d.rectangle((bx - 3, 34, bx + 3, 46), '#e0a94f'); d.line((bx, 24, bx, 34), '#ffe08a')
        for bx in (110, 640, 760): d.rectangle((bx, 60, bx + 10, 120), '#1c2858'); d.polygon([(bx - 2, 60), (bx + 5, 30), (bx + 12, 60)], '#33437e'); d.rectangle((bx + 4, 66, bx + 6, 72), '#ffb84a')
sauver(im, 'loin-3', 48)
im = neuf(MW, 230); d = ImageDraw.Draw(im); x = -20; prev = None
while x < MW:
    w, h = random.randrange(90, 170), random.randrange(46, 104); y = 230 - h
    for i in range(h):
        q = i * .28; d.line((x + 12 - q * .4, y + i, x + w - 12 + q * .4, y + i), '#2f3a72' if i % 5 else '#212a58')
    for r in range(0, h, 5): [d.point((q, y + r + 2), '#212a58') for q in range(x + (r % 2) * 3, x + w, 6)]
    neige(d, x + 10, x + w - 10, y, 5)
    for q in range(x + 26, x + w - 30, 38):
        if h > 60: d.polygon([(q - 5, y + 34), (q + 6, y + 21), (q + 17, y + 34)], '#c4d2ff'); d.rectangle((q - 1, y + 33, q + 13, y + 54), '#4a3a5c'); fenetre(d, q + 2, y + 36, 9, 13, random.random() < .8)
    q = x + random.randrange(20, w - 40); d.rectangle((q, y - 30, q + 20, y + 2), '#7a3f42')
    for r in range(y - 30, y, 5): d.line((q, r, q + 20, r), '#542a34'); d.line((q + (r // 5 % 2) * 6 + 4, r, q + (r // 5 % 2) * 6 + 4, r + 5), '#542a34')
    neige(d, q - 2, q + 22, y - 31, 3); d.rectangle((q + 3, y - 40, q + 7, y - 33), '#a5502f'); d.rectangle((q + 12, y - 38, q + 16, y - 33), '#a5502f')
    if prev: fanions(d, prev[0], prev[1], x + 14, y + 8, 12, True)
    prev = (x + w - 14, y + 8); x += w + random.randrange(8, 34)
sauver(voile(im, '#263B70', .10, .36), 'milieu-3')
# ---------------------------------------------------------------- 4. atelier
random.seed(4)
c = degrade(1000, 460, ('#081722', '#0b202c', '#0e2c38', '#123a46', '#164650')); d = ImageDraw.Draw(c)
for x in range(0, 1000, 40):
    d.line((x, 0, x, 460), '#081722', 2); d.line((x + 2, 0, x + 2, 460), '#1a4a54')
    for y in range(14, 460, 46): d.point((x + 7, y), '#2a6a70'); d.point((x + 34, y), '#2a6a70')
for y in range(60, 460, 92): d.rectangle((0, y, 1000, y + 5), '#0a1b26'); d.line((0, y, 1000, y), '#1e525c')
sauver(c, 'ciel-4', 32)
def roue(d, cx, cy, r, dents, c, f, o):
    for i in range(dents):
        a = i * 2 * math.pi / dents; p = [(cx + math.cos(a + s) * q, cy + math.sin(a + s) * q) for s, q in ((-.6 * math.pi / dents, r - 2), (-.38 * math.pi / dents, r + r * .16 + 2), (.38 * math.pi / dents, r + r * .16 + 2), (.6 * math.pi / dents, r - 2))]; d.polygon(p, c)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), c); d.arc((cx - r, cy - r, cx + r, cy + r), 180, 300, f, 2); d.ellipse((cx - r * .74, cy - r * .74, cx + r * .74, cy + r * .74), o)
    for i in range(6): a = i * math.pi / 3; d.line((cx, cy, cx + math.cos(a) * r * .78, cy + math.sin(a) * r * .78), c, max(2, r // 8))
    d.ellipse((cx - r * .26, cy - r * .26, cx + r * .26, cy + r * .26), c); d.ellipse((cx - r * .1, cy - r * .1, cx + r * .1, cy + r * .1), o)
im = neuf(LW, 460); d = ImageDraw.Draw(im); VIDE = (0, 0, 0, 0)
for bx in (230, 850):
    cy, R = 262, 92; d.ellipse((bx - R - 9, cy - R - 9, bx + R + 9, cy + R + 9), '#5b4030'); d.ellipse((bx - R - 6, cy - R - 6, bx + R + 6, cy + R + 6), '#8a6038'); d.ellipse((bx - R, cy - R, bx + R, cy + R), '#1d3f7a')
    for i in range(R): w = int(math.sqrt(R * R - i * i)); d.line((bx - w, cy + i, bx + w, cy + i), melange('#1d3f7a', '#3a68a8', i / R))
    for _ in range(26): a, q = random.random() * 6.28, random.random() * R * .9; d.point((bx + math.cos(a) * q, cy - abs(math.sin(a) * q)), '#EAF6FF')
    for x in range(bx - 60, bx + 58, 13): h = random.randrange(12, 34); d.rectangle((x, cy + 60 - h, x + 11, cy + 62), '#14284f'); d.rectangle((x + 4, cy + 52 - h // 2, x + 6, cy + 55 - h // 2), '#ffb84a')
    d.rectangle((bx - 66, cy + 60, bx + 66, cy + 63), '#14284f')
    for i in range(12):
        a = i * math.pi / 6 - math.pi / 2; d.line((bx + math.cos(a) * (R - 18), cy + math.sin(a) * (R - 18), bx + math.cos(a) * (R - 5), cy + math.sin(a) * (R - 5)), '#0e1d38', 4 if i % 3 else 7)
    d.ellipse((bx - R + 22, cy - R + 22, bx + R - 22, cy + R - 22), None, '#0e1d38'); d.line((bx, cy, bx, cy - 60), '#0e1d38', 3); d.line((bx, cy, bx - 38, cy + 20), '#0e1d38', 3)
for x, y, r, n in ((60, 230, 40, 12), (112, 300, 26, 10), (430, 220, 34, 12), (500, 306, 52, 16), (640, 246, 30, 10), (690, 330, 44, 14), (1040, 226, 38, 12), (1110, 306, 48, 14)): roue(d, x, y, r, n, '#4a3a30', '#7a5a3c', VIDE)
sauver(voile(im, '#0e2c38', .28, .18), 'loin-4')
im = neuf(MW, 460); d = ImageDraw.Draw(im)
for x in range(30, MW, 260):
    d.rectangle((x, 0, x + 16, 460), '#5b3e2c'); d.line((x, 0, x, 460), '#a8743a'); d.line((x + 16, 0, x + 16, 460), '#2c1d1c'); [d.rectangle((x + 6, y, x + 9, y + 3), '#c98f4a') for y in range(10, 460, 26)]
    d.rectangle((x - 8, 196, x + 24, 208), '#7a5236'); d.line((x - 8, 196, x + 24, 196), '#e0a94f'); d.rectangle((x - 6, 420, x + 22, 460), '#7a5236'); d.line((x - 6, 420, x + 22, 420), '#e0a94f')
    for i in range(46): d.line((x + 17 + i, 196 - int(math.sqrt(max(0, 46 ** 2 - (46 - i) ** 2))) + 46, x + 17 + i, 199 - int(math.sqrt(max(0, 46 ** 2 - (46 - i) ** 2))) + 46), '#7a5236')
for x in range(120, MW, 260):  # balanciers
    L = random.randrange(250, 330); [d.line((x + (q // 4) % 2, q, x + (q // 4) % 2 + 1, q + 2), '#c98f4a') for q in range(0, L, 4)]; d.ellipse((x - 17, L, x + 18, L + 35), '#7a4a26'); d.ellipse((x - 15, L + 1, x + 15, L + 31), '#d99a3e'); d.ellipse((x - 10, L + 4, x + 3, L + 15), '#ffe08a')
for x in range(196, MW, 260):  # lampes à vapeur
    y = random.randrange(230, 300); d.line((x, 0, x, y), '#5b3e2c', 3); d.rectangle((x - 6, y, x + 6, y + 4), '#a8743a'); d.rectangle((x - 4, y + 5, x + 4, y + 30), '#1fa79c'); d.rectangle((x - 2, y + 7, x + 1, y + 28), '#b8fff5'); d.rectangle((x - 6, y + 31, x + 6, y + 35), '#a8743a')
for x, r in ((250, 34), (560, 46), (800, 30), (1080, 44), (1330, 36), (1610, 46)): roue(d, x, 452, r, 14, '#8a5c30', '#e0a94f', VIDE)
for x in range(0, MW, 130):  # garde-corps
    if (x // 130) % 2: d.line((x, 408, x + 70, 408), '#a8743a', 2); [d.line((q, 408, q, 440), '#7a5236', 2) for q in range(x, x + 72, 14)]; d.ellipse((x - 3, 402, x + 3, 408), '#e0a94f'); d.ellipse((x + 67, 402, x + 73, 408), '#e0a94f')
sauver(voile(im, '#0e2c38', .22, .22), 'milieu-4')
# ---------------------------------------------------------------- 5. ciel étoilé
random.seed(5)
c = degrade(1000, 460, ('#0a0820', '#120e33', '#1b1547', '#261c5c', '#342672', '#463388', '#5a429c')); d = ImageDraw.Draw(c); etoiles(d, 1000, 400, 420, ['#EAF6FF', '#c9b4ff', '#FFD166', '#8fa6de'])
for i in range(900):  # voie lactée
    t = random.random(); x = t * 1000; y = 330 - t * 230 + random.gauss(0, 20); d.point((x, y), random.choice(['#4a3a8a', '#6a52b6', '#8d74d8']))
def constel(p, l):
    for a, b in l: d.line((*p[a], *p[b]), '#7a6fc0')
    for x, y in p: d.rectangle((x - 1, y - 1, x + 1, y + 1), '#ffe08a'); d.point((x, y), '#ffffff')
constel([(330, 190), (358, 184), (350, 214), (344, 218), (350, 240), (338, 244), (360, 242)], [(0, 1), (1, 2), (2, 3), (3, 0), (3, 4), (5, 6)])
constel([(500 + int(24 * math.cos(a * math.pi / 5 - math.pi / 2) * (1 if a % 2 == 0 else .42)), 214 + int(24 * math.sin(a * math.pi / 5 - math.pi / 2) * (1 if a % 2 == 0 else .42))) for a in range(10)], [(i, (i + 1) % 10) for i in range(10)])
constel([(620, 252), (650, 216), (684, 210), (716, 190)], [(0, 1), (1, 2), (2, 3)]); constel([(190, 260), (214, 230), (246, 238), (262, 206)], [(0, 1), (1, 2), (2, 3)])
sauver(c, 'ciel-5')
VI = ('#4a3a94', '#5f4bb0', '#7a61c8', '#9a7fe0', '#c9a6f4')
im = neuf(LW, 230); im = boules(im, [q for x in range(0, LW, 150) for q in amas(x + random.randrange(-30, 30), random.randrange(110, 170), 170, 50, 10)], VI[:4], .08, 3); d = ImageDraw.Draw(im)
for bx in (90, 420, 700, 1040):
    for k in range(6): x = bx + k * 13; h = random.randrange(20, 44); d.rectangle((x, 214 - h, x + 11, 230), '#2a2160'); d.polygon([(x - 1, 214 - h), (x + 5, 204 - h), (x + 12, 214 - h)], '#8b97e0'); d.rectangle((x + 4, 222 - h, x + 6, 226 - h), '#FFD166')
im = boules(im, [q for x in range(0, LW, 90) for q in amas(x, 236, 120, 40, 8)], VI[:4], .08, 4); sauver(im, 'loin-5', 48)
im = neuf(MW, 330); im = boules(im, [q for x in range(-20, MW, 330) for q in amas(x + random.randrange(-40, 40), random.randrange(90, 200), 230, 56, 11)], VI, .07, 8)
im = boules(im, [q for x in range(0, MW, 150) for q in amas(x + random.randrange(-20, 20), 340, 210, random.randrange(60, 100), 10)], VI, .07, 9); sauver(voile(im, '#342672', .12, .52), 'milieu-5')
# ---------------------------------------------------------------- 6. place du réveillon
random.seed(6)
c = degrade(1000, 460, ('#0a0d1f', '#13143a', '#1d1c52', '#2a2768', '#3d357f', '#544797')); d = ImageDraw.Draw(c); etoiles(d, 1000, 300, 220, ['#EAF6FF', '#c9b4ff', '#8fa6de']); sauver(c, 'ciel-6')
def facade(d, x, g, w, h, mur, dk):
    y = g - h; d.rectangle((x, y, x + w, g), mur); d.rectangle((x + w - 3, y, x + w, g), dk)
    for r in range(y + 3, g, 6): [d.line((q, r, q + 4, r), dk) for q in range(x + (r % 2) * 5, x + w - 4, 13)]
    rh = 22
    for i in range(rh): d.line((x - 3 + i // 2, y - i, x + w + 3 - i // 2, y - i), '#4d57a8' if i % 5 else '#3d4690')
    neige(d, x + 8, x + w - 8, y - rh, 4); neige(d, x - 4, x + w + 4, y, 2)
    for q in range(x + 9, x + w - 12, 18):
        for r in range(y + 9, g - 14, 24): fenetre(d, q, r, 9, 14, random.random() < .82, dk); d.line((q - 2, r + 15, q + 10, r + 15), '#c4d2ff')
im = neuf(LW, 210); d = ImageDraw.Draw(im); x = -14
while x < LW: w = random.randrange(58, 98); facade(d, x, 210, w, random.randrange(100, 136), *random.choice([('#5a4a86', '#3f3468'), ('#6a5290', '#493a70'), ('#524a8a', '#3a3470')])); x += w + 2
for bx in (300, 900):  # hôtel de ville
    d.rectangle((bx - 62, 74, bx + 62, 210), '#7a5f94'); [d.rectangle((q, 80, q + 5, 210), '#9a7fb0') for q in range(bx - 60, bx + 60, 23)]; d.polygon([(bx - 68, 74), (bx, 38), (bx + 68, 74)], '#5a62b4'); neige(d, bx - 66, bx + 66, 74, 3)
    for i in range(0, 68, 2): d.line((bx - 68 + i, 74 - i * .53, bx - 66 + i, 72 - i * .53), '#EAF6FF', 2)
    d.rectangle((bx - 14, 12, bx + 14, 60), '#8a6fa4'); d.polygon([(bx - 17, 12), (bx, -6), (bx + 17, 12)], '#5a62b4'); d.ellipse((bx - 11, 20, bx + 11, 42), '#c98f4a'); d.ellipse((bx - 9, 22, bx + 9, 40), '#ffe9b0'); d.line((bx, 31, bx, 24), '#3a2233'); d.line((bx, 31, bx - 5, 31), '#3a2233')
    for q in range(bx - 50, bx + 46, 23): fenetre(d, q, 92, 12, 22, True, '#493a70'); fenetre(d, q, 130, 12, 24, True, '#493a70')
sauver(voile(im, '#2a2768', .22, .30), 'loin-6')
im = neuf(MW, 230); d = ImageDraw.Draw(im); g = 202; d.rectangle((0, g - 6, MW, 230), '#5a4f94')
for r in range(g - 4, 230, 5): [d.line((q, r, q + 8, r), '#6d62a8') for q in range((r % 2) * 7, MW, 17)]
PEAU = ['#ffd1a8', '#c98f62', '#8a5a3c', '#f0b98a']; HAB = ['#c9434f', '#2f8f8a', '#4d57a8', '#c98f4a', '#7a4a90', '#3f7a5a', '#b0507a']
def passant(d, x, y, s=0):
    p, h, b = random.choice(PEAU), random.choice(HAB), random.choice(HAB); d.rectangle((x - 5, y - 16, x + 5, y - 3), h); d.line((x + 5, y - 16, x + 5, y - 3), '#3a3157'); d.rectangle((x - 4, y - 3, x - 1, y), '#2a2348'); d.rectangle((x + 1, y - 3, x + 4, y), '#2a2348')
    d.ellipse((x - 5, y - 27, x + 5, y - 15), p); d.pieslice((x - 6, y - 30, x + 6, y - 19), 180, 360, b); d.line((x - 6, y - 24, x + 6, y - 24), '#EAF6FF'); d.rectangle((x - 1, y - 32, x + 1, y - 30), '#EAF6FF'); d.point((x - 2, y - 21), '#1a1430'); d.point((x + 2, y - 21), '#1a1430'); d.line((x - 2, y - 18, x + 2, y - 18), '#a83a4e')
    if random.random() < .5: k = random.choice((-1, 1)); d.line((x + k * 6, y - 15, x + k * 9, y - 24), h, 3); d.rectangle((x + k * 9 - 1, y - 27, x + k * 9 + 1, y - 25), p)
for x in range(8, MW, 13):
    if random.random() < .8: passant(d, x, g - 6 - random.randrange(0, 5))
for x in range(0, MW, 15):
    if random.random() < .72: passant(d, x + 5, g + 2)
def stand(d, x, c1, c2):
    d.rectangle((x, 142, x + 4, g + 4), '#6a4434'); d.rectangle((x + 74, 142, x + 78, g + 4), '#6a4434'); d.rectangle((x + 5, 142, x + 73, 178), '#4a2c2a'); d.rectangle((x + 8, 150, x + 70, 176), '#ffb84a'); d.rectangle((x + 10, 152, x + 68, 164), '#ffe08a')
    passant(d, x + 38, 192); d.rectangle((x - 2, 178, x + 80, g + 4), c1); [d.rectangle((q, 180, q + 5, g + 4), c2) for q in range(x, x + 78, 12)]; d.rectangle((x - 4, 175, x + 82, 179), '#c98f62')
    for q in range(x + 6, x + 72, 9): d.rectangle((q, 170, q + 4, 174), random.choice(['#FFD166', '#EAF6FF', '#FF6B6B', '#5DE2D0']))
    for i in range(20): d.line((x - 2 - i // 3, 126 + i, x + 80 + i // 3, 126 + i), c1)
    for q in range(x - 6, x + 80, 14): d.rectangle((q, 130, q + 6, 146), c2)
    neige(d, x - 4, x + 82, 125, 6); fanions(d, x, 146, x + 78, 146, 2, True)
for i, x in enumerate((70, 480, 870, 1300)): stand(d, x, *[('#c9434f', '#ffd1a8'), ('#2f8f8a', '#EAF6FF')][i % 2])
def reverbere(d, x): d.rectangle((x - 1, 120, x + 1, g + 4), '#1a1430'); d.rectangle((x - 5, 100, x + 5, 118), '#2a2348'); d.rectangle((x - 3, 102, x + 3, 116), '#ffb84a'); d.rectangle((x - 1, 104, x + 1, 113), '#fff1c4'); neige(d, x - 6, x + 6, 98, 2)
def ballons(d, x, y):
    for k, (a, b) in enumerate(((-9, 4), (0, -5), (9, 3), (-3, 9), (6, 12))): d.line((x + a, y + b + 8, x, y + 50), '#c4d2ff'); c1 = ['#FF6B6B', '#FFD166', '#5DE2D0', '#9B87F5', '#ff9ac0'][k]; d.ellipse((x + a - 6, y + b - 7, x + a + 6, y + b + 8), c1); d.rectangle((x + a - 3, y + b - 4, x + a - 2, y + b - 2), '#fff7dd')
prev = None
for x in range(24, MW, 212):
    reverbere(d, x)
    if prev: fanions(d, prev, 100, x, 100, 13); 
    prev = x
for x in (380, 780, 1180, 1610): ballons(d, x, 138)
sauver(voile(im, '#2a2768', .08, .16), 'milieu-6', 96)
# ---------------------------------------------------------------- 7. porte de 2027
random.seed(7)
c = degrade(1000, 460, ('#0a0d1f', '#12133a', '#1c1b54', '#2b2a70', '#43408c', '#6459a4')); d = ImageDraw.Draw(c); etoiles(d, 1000, 320, 300, ['#EAF6FF', '#FFD166', '#c9b4ff', '#8fa6de']); sauver(c, 'ciel-7')
im = neuf(LW, 190); im = boules(im, [q for x in range(0, LW, 110) for q in amas(x + random.randrange(-20, 20), 196, 170, random.randrange(70, 110), 9)], ('#262a68', '#30367c', '#3f4a94', '#5b6ab4'), .12, 3); d = ImageDraw.Draw(im)
for _ in range(120):
    x, y = random.randrange(LW - 12), random.randrange(110, 178); d.rectangle((x, y, x + 9, y + 12), '#262a5c'); d.polygon([(x - 1, y), (x + 4, y - 6), (x + 10, y)], '#aab6f0'); d.rectangle((x + 3, y + 4, x + 5, y + 7), '#ffb84a')
for bx in (280, 880):
    d.rectangle((bx - 20, 66, bx + 20, 104), '#4a4a8a'); [d.rectangle((q, 72, q + 3, 88), '#ffb84a') for q in range(bx - 16, bx + 16, 8)]
    for i in range(22): r = int(18 * math.sqrt(1 - ((21 - i) / 22) ** 2)); d.line((bx - r, 44 + i, bx + r, 44 + i), '#8b97e0'); d.line((bx - r, 44 + i, bx - r + 3, 44 + i), '#EAF6FF')
    d.line((bx, 28, bx, 44), '#ffe08a', 2)
sauver(im, 'loin-7')
im = neuf(MW, 230); d = ImageDraw.Draw(im); g = 204
for x in range(0, MW, 340):
    d.rectangle((x + 40, 96, x + 250, g), '#6f5a86')
    for r in range(96, g, 9): d.line((x + 40, r, x + 250, r), '#574570'); [d.line((q, r, q, r + 9), '#574570') for q in range(x + 40 + (r // 9 % 2) * 9, x + 250, 18)]
    neige(d, x + 36, x + 254, 95, 6)
    for q in (x + 30, x + 134, x + 238):  # colonnes et bannières
        d.rectangle((q, 62, q + 26, g), '#b88a72'); d.rectangle((q, 62, q + 4, g), '#ffd9a0'); d.rectangle((q + 20, 62, q + 26, g), '#80587a'); d.rectangle((q - 6, 56, q + 32, 66), '#d9a878'); d.rectangle((q - 5, 200, q + 31, g), '#d9a878'); neige(d, q - 7, q + 33, 55, 6)
        d.polygon([(q + 3, 74), (q + 23, 74), (q + 23, 124), (q + 13, 136), (q + 3, 124)], '#FFD166'); d.polygon([(q + 5, 76), (q + 21, 76), (q + 21, 123), (q + 13, 132), (q + 5, 123)], '#7a1f48'); d.line((q + 13, 82, q + 13, 92), '#FFD166'); d.line((q + 9, 87, q + 17, 87), '#FFD166'); d.line((q + 10, 84, q + 16, 90), '#FFD166'); d.line((q + 10, 90, q + 16, 84), '#FFD166'); d.polygon([(q + 9, 100), (q + 17, 100), (q + 13, 108)], '#FFD166'); d.line((q + 13, 108, q + 13, 116), '#FFD166'); d.line((q + 10, 116, q + 16, 116), '#FFD166')
    for q in (x + 78, x + 182):
        d.ellipse((q - 2, 112, q + 38, 152), '#FFD166'); d.rectangle((q - 2, 132, q + 38, g), '#FFD166'); d.ellipse((q + 1, 115, q + 35, 149), '#33285e'); d.rectangle((q + 1, 132, q + 35, g), '#33285e'); d.rectangle((q + 14, 150, q + 22, g), '#ffb84a'); d.rectangle((q + 16, 150, q + 20, g), '#ffe08a')
    for q in range(x + 262, x + 372, 9): d.rectangle((q, 176, q + 2, g), '#3a3157')
    d.rectangle((x + 256, 172, x + 372, 176), '#3a3157'); neige(d, x + 256, x + 372, 171, 3); reverbere(d, x + 312)
d.rectangle((0, g, MW, 230), '#5a4a7a'); neige(d, 0, MW - 1, g, 4); sauver(voile(im, '#2b2a70', .10, .18), 'milieu-7')

# ---------------------------------------------------------------- grande horloge (planche 2, fragments effacés)
b = Image.open(PLANCHE2).convert('RGB').crop((313, 566, 637, 948)); a = np.asarray(b).copy()
import cv2
m = np.zeros(a.shape[:2], np.uint8); C = [(402, 652), (472, 618), (544, 652), (584, 717), (568, 790), (377, 790), (365, 717), (473, 824)]
for x, y in C: cv2.fillPoly(m, [np.array([[x - 313 - 21, y - 566], [x - 313, y - 566 - 30], [x - 313 + 21, y - 566], [x - 313, y - 566 + 30]])], 255)
cv2.rectangle(m, (425 - 313, 714 - 566), (521 - 313, 756 - 566), 255, -1)
a = cv2.inpaint(a, m, 5, cv2.INPAINT_TELEA).astype(float)
k = cv2.GaussianBlur((m > 0).astype(np.float32), (0, 0), 3)[..., None] * .82; k[790 - 566 + 10:, 420 - 313:530 - 313] *= .2; a = (a * (1 - k) + np.array(H('#4a2f5c')) * k).astype(np.uint8); fond = Image.fromarray(a); fond = fond.resize((170, 200), Image.BOX).quantize(48, method=0, kmeans=2, dither=0).convert('RGB'); A = np.asarray(fond).copy()
al = np.zeros((200, 170), np.uint8)
for y in range(200):
    for x in range(170): al[y, x] = 255 if y > 78 or (x - 85) ** 2 / 84 ** 2 + (y - 80) ** 2 / 78 ** 2 < 1 else 0
hor = Image.fromarray(np.dstack([A, al])); d = ImageDraw.Draw(hor); d.ellipse((54, 58, 114, 118), '#4a2c44'); d.ellipse((54, 58, 114, 118), None, '#e0a94f'); hor.save(OUT + 'horloge.png', optimize=True)
print('fragments', [(round((x - 313) * 170 / 324), round((y - 566) * 200 / 382)) for x, y in C])

# ---------------------------------------------------------------- objets
for n, k in enumerate(('rouge', 'orange', 'jaune', 'vert', 'cyan', 'violet', 'or'), 1): G[k].save(OUT + f'fragment-{n}.png')
def deux(im, nom):  # image 0 grognonne, image 1 étonnée
    w, h = im.size; f = neuf(w * 2, h); f.alpha_composite(im, (0, 0)); f.alpha_composite(im, (w, 0)); return f
l = deux(O['lanterne'], 'lanterne'); d = ImageDraw.Draw(l)
for k in (0, 26):
    d.rectangle((k + 9, 20, k + 21, 31), '#ffe9a0')
    if k == 0: d.line((10, 21, 13, 23), '#7a3524'); d.line((20, 21, 17, 23), '#7a3524')
    d.rectangle((k + 11, 24, k + 12, 26), '#3a2233'); d.rectangle((k + 18, 24, k + 19, 26), '#3a2233'); d.line((k + 13, 30 - (k > 0), k + 17, 30 - (k > 0)), '#7a3524')
l.save(OUT + 'lanterne.png')
l = deux(O['nuage'], 'nuage'); d = ImageDraw.Draw(l); d.line((13, 8, 17, 10), '#2a1c4c', 2); d.line((26, 8, 22, 10), '#2a1c4c', 2); d.rectangle((57, 15, 61, 17), '#2a1c4c'); l.save(OUT + 'nuage.png')
r = neuf(60, 34)
for k in (0, 30):  # réveil mécanique
    d = ImageDraw.Draw(r); d.ellipse((k + 3, 1, k + 12, 10), '#e0a94f', '#5b3320'); d.ellipse((k + 17, 1, k + 26, 10), '#e0a94f', '#5b3320'); d.rectangle((k + 14, 0, k + 15, 6), '#5b3320'); d.line((k + 6, 28, k + 3, 33), '#5b3320', 3); d.line((k + 23, 28, k + 26, 33), '#5b3320', 3)
    d.ellipse((k + 2, 5, k + 27, 30), '#5b3320'); d.ellipse((k + 3, 6, k + 26, 29), '#c2521f' if k == 0 else '#d98a4a'); d.ellipse((k + 6, 9, k + 23, 26), '#fff1c4')
    d.rectangle((k + 10, 15, k + 11, 18), '#3a2233'); d.rectangle((k + 18, 15, k + 19, 18), '#3a2233')
    if k == 0: d.line((8, 12, 12, 14), '#3a2233'); d.line((21, 12, 17, 14), '#3a2233'); d.line((12, 22, 17, 22), '#3a2233')
    else: d.ellipse((k + 13, 20, k + 16, 23), '#3a2233')
r.save(OUT + 'reveil.png')
base = np.asarray(Image.open(OUT + 'pics.png').convert('RGBA'))
def teinte(nom, cs):
    a = base.copy(); refs = [H(c) for c in ('#FFFFFF', '#EAF6FF', '#A9D8F5', '#5FA3DC', '#35609F')]
    for q, c in zip(refs, cs): a[(base[..., :3] == q).all(-1) & (base[..., 3] > 0), :3] = H(c)
    Image.fromarray(a).save(OUT + nom + '.png')
teinte('pics-2', ('#ffb0a0', '#e0605c', '#a83a4e', '#6f2a40', '#3f1c30')); teinte('pics-4', ('#fff1c4', '#ffd166', '#c98f4a', '#8a5a30', '#4a2c2a')); teinte('pics-5', ('#ffffff', '#ffe0ff', '#e07ad8', '#a04ab0', '#5a2a80'))
m = neuf(80, 20); d = ImageDraw.Draw(m); d.rectangle((0, 2, 79, 13), '#5b3320'); d.rectangle((1, 2, 78, 11), '#c98f4a'); d.line((1, 2, 78, 2), '#fff1c4'); d.line((1, 3, 78, 3), '#ffe08a'); d.line((1, 11, 78, 11), '#7a4a26')
for x in range(6, 78, 12): d.rectangle((x, 6, x + 1, 7), '#5b3320')
for x in (14, 58): d.ellipse((x, 10, x + 8, 18), '#5b3320'); d.ellipse((x + 2, 12, x + 6, 16), '#5DE2D0')
d.polygon([(34, 7), (38, 4), (38, 10)], '#5DE2D0'); d.polygon([(46, 7), (42, 4), (42, 10)], '#5DE2D0'); m.save(OUT + 'mobile.png')
rb = neuf(112, 30); rb = boules(rb, [(x, 17 + (i % 2) * 2, 13, 11) for i, x in enumerate(range(12, 104, 11))], ('#3aa6b0', '#5DE2D0', '#a5fff0', '#ffffff'), .05, 3); d = ImageDraw.Draw(rb)
for x in (28, 56, 84): d.polygon([(x, 13), (x - 5, 19), (x + 5, 19)], '#1f5f66'); d.rectangle((x - 1, 19, x + 1, 23), '#1f5f66')
rb.save(OUT + 'rebond.png')
j = neuf(20, 12); d = ImageDraw.Draw(j); d.rectangle((2, 4, 17, 11), '#5b3320'); d.rectangle((3, 4, 16, 10), '#a8743a'); d.rectangle((0, 1, 19, 4), '#c98f4a'); d.line((0, 1, 19, 1), '#ffe08a'); [d.rectangle((x, 6, x + 1, 9), '#2c1d1c') for x in (5, 9, 13)]; j.save(OUT + 'buse.png')
v = neuf(20 * 3, 64)
for k in range(3):
    random.seed(k); q = boules(neuf(20, 64), [(10 + random.randrange(-3, 4), y, 3 + (64 - y) * .09 + random.random() * 2, 5) for y in range(60, 4, -5)], ('#8fd8d8', '#c8f5f2', '#EAF6FF', '#ffffff'), .1, k); v.alpha_composite(q, (k * 20, 0))
v.save(OUT + 'vapeur.png')
q = O['luma'].copy(); f = neuf(70, 32); f.alpha_composite(q, (1, 0)); f.alpha_composite(O['luma2'], (38, 3)); f.save(OUT + 'luma.png')
O['fille'].save(OUT + 'fille.png'); O['gars'].save(OUT + 'gars.png')
# décors posés au sol
random.seed(8)
s = boules(neuf(56, 34), amas(28, 40, 54, 38, 7), ('#0d4a4c', '#177066', '#2f9a7c', '#6fd6a0'), .3, 2); s.save(OUT + 'buisson.png'); s = boules(neuf(50, 30), amas(25, 36, 48, 34, 7), ('#7a2740', '#b8404e', '#e8605c', '#ff9a88'), .3, 3); s.save(OUT + 'buisson-corail.png')
s = neuf(30, 26); d = ImageDraw.Draw(s)
for x, h, r, c1 in ((10, 14, 9, '#ff9f45'), (22, 8, 6, '#FF6B6B')): d.rectangle((x - 2, 26 - h, x + 2, 25), '#fff1c4'); d.pieslice((x - r, 26 - h - r, x + r, 26 - h + r), 180, 360, c1); d.line((x - r, 26 - h, x + r, 26 - h), '#7a3524'); d.rectangle((x - 4, 26 - h - 5, x - 3, 26 - h - 4), '#fff7dd'); d.point((x + 3, 26 - h - 4), '#fff7dd')
s.save(OUT + 'champignon.png')
s = neuf(36, 46); d = ImageDraw.Draw(s); d.rectangle((3, 8, 32, 45), '#8a4a42')
for r in range(8, 46, 6): d.line((3, r, 32, r), '#5b2d33'); [d.line((q, r, q, r + 6), '#5b2d33') for q in range(3 + (r // 6 % 2) * 5, 32, 10)]
d.rectangle((3, 8, 5, 45), '#b8645a'); d.rectangle((7, 1, 13, 7), '#c2521f'); d.rectangle((21, 2, 27, 7), '#c2521f'); neige(d, 1, 34, 8, 3); s.save(OUT + 'cheminee.png')
s = neuf(44, 40); d = ImageDraw.Draw(s); d.polygon([(0, 19), (22, 2), (43, 19)], '#33407a'); d.rectangle((5, 18, 38, 39), '#5a4a78'); fenetre(d, 13, 20, 18, 18); d.line((13, 29, 30, 29), '#3a2233'); [d.line((21 - i, 2 + int(i * .8), 21 - i, 5 + int(i * .8)), '#EAF6FF') for i in range(22)]; [d.line((22 + i, 2 + int(i * .8), 22 + i, 5 + int(i * .8)), '#c4d2ff') for i in range(22)]; s.save(OUT + 'lucarne.png')
s = neuf(46, 46); roue(ImageDraw.Draw(s), 22, 22, 18, 10, '#c98f4a', '#ffe08a', VIDE); s.save(OUT + 'engrenage.png')
s = neuf(18, 50); d = ImageDraw.Draw(s); d.rectangle((3, 44, 14, 49), '#a8743a'); d.line((3, 44, 14, 44), '#ffe08a'); d.rectangle((4, 6, 13, 44), '#1fa79c'); d.rectangle((6, 8, 9, 42), '#b8fff5'); d.rectangle((2, 2, 15, 6), '#c98f4a'); d.line((2, 2, 15, 2), '#ffe08a'); d.rectangle((4, 24, 13, 26), '#a8743a'); s.save(OUT + 'tube.png')
s = neuf(60, 26); d = ImageDraw.Draw(s); d.rectangle((0, 3, 59, 5), '#c98f4a'); d.line((0, 3, 59, 3), '#ffe08a'); [d.rectangle((x, 5, x + 2, 25), '#a8743a') for x in range(3, 58, 9)]; d.ellipse((0, 0, 6, 6), '#ffe08a'); d.ellipse((53, 0, 59, 6), '#ffe08a'); s.save(OUT + 'rampe.png')
s = boules(neuf(60, 30), amas(30, 36, 58, 34, 8), VI[1:] + ('#fbe9ff',), .05, 5); s.save(OUT + 'volute.png')
s = neuf(26, 56); d = ImageDraw.Draw(s); d.line((13, 20, 13, 55), '#c4d2ff'); p = [(13 + (12 if i % 2 == 0 else 5) * math.cos(i * math.pi / 5 - math.pi / 2), 13 + (12 if i % 2 == 0 else 5) * math.sin(i * math.pi / 5 - math.pi / 2)) for i in range(10)]; d.polygon(p, '#FFD166', '#c98f4a'); d.rectangle((9, 9, 11, 11), '#fff7dd'); s.save(OUT + 'etoile-pied.png')
s = neuf(34, 74); ballons(ImageDraw.Draw(s), 17, 14); ImageDraw.Draw(s).rectangle((13, 64, 21, 73), '#7a4a90'); s.save(OUT + 'ballons.png')
s = neuf(38, 46); d = ImageDraw.Draw(s); d.line((6, 8, 1, 45), '#8a5a3c', 2); d.line((31, 8, 36, 45), '#8a5a3c', 2); d.rectangle((3, 4, 34, 38), '#c98f62'); d.rectangle((5, 6, 32, 36), '#2a1c2c'); d.line((9, 12, 28, 12), '#ffe08a'); d.line((12, 16, 25, 16), '#ffe08a'); d.polygon([(11, 22), (17, 22), (14, 28)], '#ffe08a'); d.polygon([(20, 22), (26, 22), (23, 28)], '#ffe08a'); d.line((14, 28, 14, 33), '#ffe08a'); d.line((23, 28, 23, 33), '#ffe08a'); s.save(OUT + 'panneau.png')
s = neuf(40, 40); d = ImageDraw.Draw(s); [d.rectangle((x, 12, x + 2, 39), '#3a3157') for x in range(3, 38, 7)]; d.rectangle((0, 10, 39, 13), '#4a3f70'); neige(d, 0, 39, 9, 3); s.save(OUT + 'balustrade.png')
