"""Boule de neige, pics, stalactite, bonhomme animé et geste de tir. Usage : python3 tools/art/pieges.py src/assets"""
import sys
from PIL import Image, ImageDraw
D = sys.argv[1]
C = {'k': '#11152B', 'w': '#FFFFFF', 'n': '#EAF6FF', 'b': '#A9D8F5', 'c': '#5FA3DC', 'm': '#35609F', '.': None}
def dessin(nom, lignes):
    im = Image.new('RGBA', (len(lignes[0]), len(lignes)))
    for y, l in enumerate(lignes):
        for x, c in enumerate(l):
            if C[c]: im.putpixel((x, y), tuple(int(C[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    im.save(f'{D}/{nom}.png')
dessin('boule', ['...kkkk...', '.kkwwwwkk.', '.kwwwwwnk.', 'kwwwwwwnbk', 'kwwwwwnnbk', 'kwwwwnnnbk', 'kwnnnnnbbk', '.knnnnbbk.', '.kkbbbbkk.', '...kkkk...'])
dessin('pics', ['........k.......', '.......kwk......', '.......kwk......', '..k....kwbk.....', '.kwk..kwnbk..k..', '.kwk..kwnbk.kwk.', '.kwbk.kwnbk.kwk.', 'kwnbk.kwnbckkwbk', 'kwnbckwnnbckwnbk', 'kwnbckwnnbckwnbk', 'kwnbckwnnbcmwnbk', 'kwnbcmwnnbcmwnck', 'knnbcmnnnbcmnnck', 'kbbccmbbbccmbbck'])
dessin('stalactite', ['knnnnnnnnnnk', 'kwwnnnnnbbck', 'kwwnnnnbbcck', '.kwwnnnbbck.', '.kwwnnbbcck.', '.kwwnnbbck..', '..kwwnbbck..', '..kwwnbcck..', '..kwwnbck...', '...kwnbck...', '...kwnbck...', '...kwnbk....', '....kwbk....', '....kwck....', '....kwck....', '....kwk.....', '....kwk.....', '.....k......', '.....k......'])
# Bonhomme : 0 malicieux, 1 touché (sans chapeau, étonné)
b = Image.open(f'{D}/bonhomme.png').convert('RGBA').crop((0, 0, 38, 48))
f = Image.new('RGBA', (76, 48)); f.paste(b, (0, 0))
d = ImageDraw.Draw(f)
if b.getpixel((17, 16))[3]: d.line((15, 16, 18, 17), fill='#11152B'); d.line((22, 17, 25, 16), fill='#11152B')
s = Image.new('RGBA', (38, 48)); e = ImageDraw.Draw(s); e.ellipse((9, 9, 28, 30), fill='#EAF6FF', outline='#A9B8E8'); e.ellipse((11, 10, 27, 26), fill='#F6F8FF')
t = b.copy(); t.paste((0, 0, 0, 0), (0, 0, 38, 18)); s.paste(t, (0, 0), t)
s.paste((0, 0, 0, 0), (0, 18, 9, 21))
f.paste(s, (38, 0)); f.save(f'{D}/bonhomme.png')
# Piko : image 11, bras tendu
p = Image.open(f'{D}/piko.png').convert('RGBA'); base = p.crop((0, 0, 48, 48)); q = Image.new('RGBA', (576, 48)); q.paste(p.crop((0, 0, 528, 48)), (0, 0))
g = ImageDraw.Draw(base); g.rectangle((26, 30, 38, 35), fill='#11152B'); g.rectangle((26, 31, 34, 34), fill='#1F2E63'); g.rectangle((35, 31, 37, 34), fill='#A85F38')
q.paste(base, (528, 0)); q.save(f'{D}/piko.png')
