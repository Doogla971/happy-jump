"""Années du cadran, vignettes de la carte et image de partage. Usage : python3 divers.py src/assets police-jersey.ttf police-press-start.ttf public"""
import sys, random
from PIL import Image, ImageDraw, ImageFont
D, J, P, PUB = sys.argv[1] + '/', sys.argv[2], sys.argv[3], sys.argv[4] + '/'
def texte(t, police, taille, c, ombre=None):
    f = ImageFont.truetype(police, taille); b = f.getbbox(t); m = Image.new('L', (b[2] + 2, b[3] + 4)); ImageDraw.Draw(m).text((0, 0), t, font=f, fill=255); m = m.point(lambda v: 255 if v > 110 else 0)
    im = Image.new('RGBA', m.size); 
    if ombre: im.paste(ombre, (0, 2), m.crop((0, 0, m.width, m.height - 2)))
    im.paste(c, (0, 0), m); return im.crop(im.getbbox())
for t in ('2026', '2027'): texte(t, J, 30, '#ffe282', '#7a3524').save(D + f'an-{t}.png')
for t in '321': texte(t, P, 32, '#ffe282', '#7a3524').save(D + f'compte-{t}.png')
def scene(n, w, h, x0=260):
    v = Image.new('RGBA', (w, 280)); c = Image.open(D + f'ciel-{n}.png').convert('RGBA'); v.paste(c.crop((500 - w // 2, 180, 500 - w // 2 + w, 460)))
    for k, b in (('loin', 240), ('milieu', 252)):
        m = Image.open(D + f'{k}-{n}.png').convert('RGBA'); m = m.crop((x0, 0, x0 + w, m.height)); y = b - m.height
        if y < 0: m = m.crop((0, -y, w, m.height)); y = 0
        v.alpha_composite(m, (0, y))
    t = Image.open(D + f'tuiles-{n}.png').convert('RGBA')
    for x in range(w // 16 + 1):
        for r in range(4): k = (x * 7 + r) % 4 * 16 + (64 if r else 0); v.alpha_composite(t.crop((k, 0, k + 16, 16)), (x * 16, 224 + r * 16)) if x * 16 < w else None
    return v.crop((0, 280 - h, w, 280))
for n in range(1, 8):
    v = scene(n, 288, 190, {2: 330, 3: 250, 4: 170, 5: 260, 6: 230, 7: 20}.get(n, 120)).crop((0, 0, 288, 162))
    if n == 7: h = Image.open(D + 'horloge.png').convert('RGBA').crop((0, 66, 170, 200)); v.alpha_composite(h, (59, 0))
    v.resize((96, 54), Image.BOX).convert('RGB').quantize(48, dither=0).save(D + f'vignette-{n}.png', optimize=True)
s = scene(1, 400, 210, 120); d = ImageDraw.Draw(s)
pk = Image.open(D + 'piko.png').convert('RGBA'); s.alpha_composite(pk.crop((240, 0, 288, 48)), (70, 88)); s.alpha_composite(Image.open(D + 'tic.png').convert('RGBA').crop((0, 0, 26, 30)), (36, 70)); s.alpha_composite(Image.open(D + 'bonhomme.png').convert('RGBA').crop((0, 0, 38, 48)), (180, 107))
for x in (140, 250, 280): s.alpha_composite(Image.open(D + 'etincelle.png').convert('RGBA'), (x, 90))
p = Image.open(D + 'porte.png').convert('RGBA'); s.alpha_composite(p, (320, 154 - p.height))
t = texte('HAPPY JUMP', P, 32, '#FFD166', '#7a3524'); s.alpha_composite(t, ((400 - t.width) // 2, 16)); t = texte('En route vers 2027', J, 15, '#EAF6FF', '#0A0D1F'); s.alpha_composite(t, ((400 - t.width) // 2, 52))
s.convert('RGB').resize((1200, 630), 0).save(PUB + 'apercu.png', optimize=True)
