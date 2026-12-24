"""Dessine les images du niveau 1 (base 480 x 270, sans lissage) à partir des sprites extraits des planches.
Usage : python3 niveau1.py spr.pkl porte.png dossier_sortie"""
import sys, random, pickle
from PIL import Image, ImageDraw
import numpy as np
S=pickle.load(open(sys.argv[1],'rb')); out=sys.argv[3]+'/'
P,O,G=S['P'],S['O'],S['G']
def H(s): return tuple(int(s[i:i+2],16) for i in(1,3,5))
new=lambda w,h: Image.new('RGBA',(w,h))
random.seed(27)
# ---------- ciel 1000 x 460, aligné en bas
W,Hh=1000,460
cs=np.array([H(c) for c in('#0d1024','#11152B','#141b3a','#19244c','#20305f','#263B70','#30498a','#3b57a0','#4660a6')],float)
B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
yy,xx=np.mgrid[0:Hh,0:W]; i=np.minimum(8,(yy/Hh*8+B[yy%4,xx%4]).astype(int)); sky=Image.fromarray(cs[i].astype(np.uint8)).convert('RGBA'); d=ImageDraw.Draw(sky)
for _ in range(260):
    x,y=random.randrange(W),random.randrange(330); d.point((x,y),random.choice(['#EAF6FF','#9B87F5','#8fa6de']))
    if random.random()<.1:
        for q in((x-1,y),(x+1,y),(x,y-1),(x,y+1)): d.point(q,'#8fa6de')
sky.convert('RGB').quantize(64,dither=0).save(out+'ciel-1.png')
moon=new(50,50); d=ImageDraw.Draw(moon)
for y in range(-24,25):
    for x in range(-24,25):
        if x*x+y*y<=560: d.point((25+x,25+y),'#fff1c4' if (x+5)**2+(y+5)**2<420 else '#f3dca0')
for cx,cy,r in((-8,-6,5),(6,4,7),(9,-11,3),(-6,11,4)):
    for y in range(-r,r+1):
        for x in range(-r,r+1):
            if x*x+y*y<=r*r: d.point((25+cx+x,25+cy+y),'#e2c78d' if x+y>-r*.6 else '#cfae78')
moon.save(out+'lune.png')
cl=new(170,34); d=ImageDraw.Draw(cl)
for i in range(11):
    r=random.randrange(6,12); x=20+i*13; y=20+random.randrange(-3,3); d.ellipse((x-r*1.5,y-r*.6,x+r*1.5,y+r*.6),'#2f4580')
for i in range(6):
    r=random.randrange(4,8); x=40+i*17; d.ellipse((x-r*1.6,14-r*.4,x+r*1.6,14+r*.4),'#4660a6')
cl.save(out+'nuage-ciel.png')
# ---------- lointain
def sapin(d,x,g,h,neige=True,c=('#1f4a48','#173a3d')):
    for i in range(h):
        k=i%11; hw=2+i*.32+k*.55-3
        if hw>0:
            d.line((x-hw,g-h+i,x+hw,g-h+i),c[0] if k<8 else c[1])
            if neige and k<4: d.line((x-hw,g-h+i,x-hw*.1,g-h+i),'#EAF6FF' if k<2 else '#b8c8fa')
    d.rectangle((x-2,g,x+2,g+4),'#4d2f35')
W=1200; far=new(W,170); d=ImageDraw.Draw(far)
hh=[44+int(15*np.sin(x/61)+8*np.sin(x/23+1)) for x in range(W)]
for x in range(W): d.line((x,hh[x],x,170),'#22335f'); d.line((x,hh[x],x,hh[x]+2),'#5b76b8')
for x in range(0,W,8):
    y=hh[x]+random.randrange(6,40); h0=random.randrange(10,20)
    for i in range(h0): d.line((x-i//3,y+i,x+i//3,y+i),'#1a2850')
    d.point((x,y),'#8fa6de'); d.point((x-1,y+3),'#5b76b8')
for bx in(120,480,860):
    for k in range(7):
        x=bx+k*12; y=hh[min(W-1,x)]-4-(k%3)*3; d.rectangle((x,y,x+9,y+22),'#1c2a55'); d.polygon([(x-2,y),(x+4,y-7),(x+11,y)],'#6f8bcf'); d.rectangle((x+3,y+4,x+5,y+7),'#FFD166')
    x=bx+40; y=hh[x]-24; d.rectangle((x,y,x+8,y+30),'#1c2a55'); d.polygon([(x-1,y),(x+4,y-16),(x+9,y)],'#5b76b8'); d.rectangle((x+3,y+5,x+5,y+8),'#FFD166')
far.save(out+'loin-1.png')
# ---------- village (parallaxe moyenne)
def maison(d,x,g,w,h,wall,dk,cols,porte=False):
    y=g-h; d.rectangle((x,y,x+w,g),wall); li=tuple(min(255,int(v*1.18)) for v in H(wall))
    for q in range(y+2,g,5):
        for z in range(x+(q//5%2)*4,x+w-3,9): d.line((z,q,z+4,q),dk); d.point((z+1,q+2),li)
    for z in(x,x+w//2,x+w-1): d.rectangle((z-1,y,z+1,g),dk)
    d.line((x,y+h//2,x+w,y+h//2),dk,2); d.rectangle((x+w-6,y,x+w,g),dk)
    rh=int(w*.5)
    d.rectangle((x+w-15,y-rh+2,x+w-7,y-rh//2+2),dk); d.rectangle((x+w-16,y-rh,x+w-6,y-rh+3),'#EAF6FF')
    for i in range(rh+1):
        hw=(w/2+7)*(i/rh); cx=x+w/2; q=y-rh+i
        d.line((cx-hw,q,cx+hw,q),'#8b97e0' if i%6 else '#7480cc'); d.line((cx-hw,q,cx-hw+4,q),'#EAF6FF'); d.line((cx+hw*.3,q,cx+hw,q),'#6a75c0' if i%6 else '#5a64ad')
    for z in range(x-7,x+w+7,3):
        L=random.randrange(2,6); d.rectangle((z,y,z+2,y+L),'#c9d6ff'); d.point((z+1,y+L+1),'#EAF6FF')
    d.line((x-7,y,x+w+7,y),'#EAF6FF')
    if w>50:
        cx=x+w//2; q=y-rh//2-2; d.ellipse((cx-6,q-6,cx+6,q+6),dk); d.ellipse((cx-4,q-4,cx+4,q+4),'#ffc55c'); d.line((cx,q-4,cx,q+4),dk); d.line((cx-4,q,cx+4,q),dk)
    for r in range(2):
        for c in range(cols):
            wx=x+7+c*((w-14)//cols)+2; wy=y+10+r*(h//2)
            if wy+13>g-3: continue
            if porte and r==1 and c==cols//2:
                d.rectangle((wx-2,wy-2,wx+11,g),'#3a2233'); d.rectangle((wx,wy,wx+9,g),'#a5502f'); d.line((wx+4,wy,wx+4,g),'#7a3524'); d.ellipse((wx+1,wy+3,wx+8,wy+10),'#2f7a4d'); d.rectangle((wx+3,wy+5,wx+6,wy+8),'#a5502f'); d.rectangle((wx+3,wy+9,wx+6,wy+11),'#FF6B6B'); continue
            allume=random.random()<.86
            d.rectangle((wx-1,wy-1,wx+10,wy+13),'#3a2233'); d.rectangle((wx,wy,wx+9,wy+12),'#ffb84a' if allume else '#33406f')
            if allume: d.rectangle((wx+1,wy+2,wx+8,wy+8),'#ffe08a')
            d.line((wx+4,wy,wx+4,wy+12),'#7a4630'); d.line((wx,wy+6,wx+9,wy+6),'#7a4630'); d.rectangle((wx-2,wy+13,wx+11,wy+14),'#EAF6FF')
def guirlande(d,x0,y0,x1,y1,s):
    for x in range(x0,x1+1):
        t=(x-x0)/(x1-x0); y=round(y0+(y1-y0)*t+s*4*t*(1-t)); d.point((x,y),'#2f7a4d'); d.point((x,y+1),'#1f4a35')
        if (x-x0)%9==4: d.rectangle((x-1,y+1,x+1,y+3),['#FFD166','#FF6B6B','#5DE2D0'][(x//9)%3]); d.point((x,y+1),'#fff7dd')
W=1700; g=210; mid=new(W,230); d=ImageDraw.Draw(mid)
walls=[('#7b4a50','#5b3340'),('#6a4458','#4d2f45'),('#5f4560','#432f4b'),('#74505a','#553643'),('#584a6e','#3e3454')]
x=10; prev=None
while x<W-90:
    if random.random()<.24:
        for k in range(3): sapin(d,x+12+k*19,g,random.randrange(40,74))
        x+=66; prev=None; continue
    w=random.choice([44,52,58,68]); h=random.choice([54,66,76,92]); a,b=random.choice(walls)
    maison(d,x,g,w,h,a,b,3 if w>56 else 2,porte=random.random()<.6)
    if prev and random.random()<.8: guirlande(d,prev[0],prev[1],x-2,g-h+8,12)
    prev=(x+w+2,g-h+8); x+=w+random.randrange(20,38)
d.rectangle((0,g,W,230),'#31457f')
for x in range(W): 
    t=int(3*np.sin(x/19)+2*np.sin(x/7)); d.line((x,g-3+t,x,g+3),'#8b97e0'); d.line((x,g-3+t,x,g-2+t),'#c4d2ff')
a=np.asarray(mid).astype(float); f=np.linspace(0,.34,230)[:,None,None]; a[...,:3]=a[...,:3]*(1-f-.10)+np.array(H('#263B70'))*(f+.10); mid=Image.fromarray(a.astype(np.uint8)); mid.save(out+'milieu-1.png')
# ---------- tuiles : 0-3 dessus, 4-7 plein, 8-10 plateforme (gauche, milieu, droite), 11-13 plateforme d'aide
def tile(top,seed):
    random.seed(seed); t=new(16,16); d=ImageDraw.Draw(t); d.rectangle((0,0,15,15),'#2c2a4a')
    for r in range(2):
        for c in range(-1,2):
            x=c*10+(5 if r else 0)-1; y=r*8; col=random.choice(['#5a4a66','#64506c','#524461']); d.rectangle((x+1,y+1,x+9,y+7),col); d.line((x+1,y+1,x+8,y+1),'#83698a'); d.line((x+1,y+7,x+9,y+7),'#40355a')
    if top:
        for x in range(16):
            L=5+int(2*np.sin(x*2*np.pi/16)+1.5*np.sin(x*4*np.pi/16+seed)); d.line((x,0,x,L),'#c4d2ff'); d.line((x,0,x,2),'#EAF6FF'); d.point((x,L),'#8b97e0')
    return t
def pl(k,neige,bord):
    t=new(16,16); d=ImageDraw.Draw(t); a,b=(1 if k==0 else 0),(14 if k==2 else 15)
    d.rectangle((a,4,b,11),bord[0]); d.line((a,11,b,11),bord[1]); d.line((a,7,b,7),bord[1])
    for z in(4,12): d.point((z,9),bord[2]); d.point((z,5),bord[2])
    for x in range(a,b+1): L=4+(x*7%5==0)*2+(x*5%7==0); d.line((x,0,x,L),neige[1]); d.line((x,0,x,2),neige[0])
    return t
ts=new(16*14,16)
for i in range(4): ts.alpha_composite(tile(1,i),(i*16,0)); ts.alpha_composite(tile(0,i+9),(64+i*16,0))
for k in range(3):
    ts.alpha_composite(pl(k,('#EAF6FF','#c4d2ff'),('#8a5a48','#5b3340','#c98f62')),(128+k*16,0)); ts.alpha_composite(pl(k,('#c9fff6','#5DE2D0'),('#2f8f8a','#1f5f66','#c9fff6')),(176+k*16,0))
ts.save(out+'tuiles-1.png')
# ---------- Piko : 11 cases de 48 px, têtes alignées
def al(im):
    c=new(48,48); c.alpha_composite(im,(10,48-im.height)); return np.asarray(c)
ref=al(P['idle'])
def cell(im,dy=0):
    best=None
    for dx in range(0,20):
        if dx+im.width>48: break
        c=new(48,48); c.alpha_composite(im,(dx,48-im.height)); a=np.asarray(c); o=((a[2:20,:,3]>0)&(ref[2:20,:,3]>0)).sum()-((a[2:20,:,3]>0)^(ref[2:20,:,3]>0)).sum()
        if best is None or o>best[0]: best=(o,dx)
    c=new(48,48); c.alpha_composite(im,(best[1],48-im.height)); 
    if dy: e=new(48,48); e.paste(c.crop((0,max(0,-dy),48,48)),(0,0)); c=e
    return c
idle=cell(P['idle']); resp=new(48,48); resp.paste(idle.crop((0,0,48,34)),(0,1)); resp.alpha_composite(idle.crop((0,35,48,48)),(0,35))
passe=new(48,48); passe.paste(idle.crop((0,1,48,48)),(0,0)); 
win=cell(P['win']); win2=cell(P['win'],-2)
fr=[idle,resp,cell(P['walk1']),passe,cell(P['walk2']),cell(P['jump']),cell(P['fall']),cell(P['land']),win,win2,cell(P['dos'])]
sh=new(48*len(fr),48)
for i,f in enumerate(fr): sh.paste(f,(48*i,0))
sh.save(out+'piko.png')
# ---------- petits objets
t=new(52,30); t.alpha_composite(O['tic'],(0,0)); t.alpha_composite(O['tic2'],(27,3)); t.save(out+'tic.png')
for n,k in(('etincelle','or'),): G[k].save(out+n+'.png')
O['neige'].save(out+'bonhomme.png'); Image.open(sys.argv[2]).convert('RGBA').save(out+'porte.png')
def lampe(on):
    l=new(18,56); d=ImageDraw.Draw(l); d.rectangle((8,16,9,55),'#1a1c38'); d.line((8,16,8,55),'#4b5590'); d.rectangle((5,53,12,55),'#1a1c38'); d.rectangle((4,4,13,16),'#2c2a4a'); d.rectangle((5,6,12,15),'#ffb84a' if on else '#3b4778'); d.rectangle((7,8,10,14),'#fff1c4' if on else '#4b5590'); d.rectangle((3,2,14,4),'#EAF6FF'); d.rectangle((5,0,12,2),'#c4d2ff'); return l
l=new(36,56); l.alpha_composite(lampe(0),(0,0)); l.alpha_composite(lampe(1),(18,0)); l.save(out+'lampadaire.png')
random.seed(4); s=new(64,78); sapin(ImageDraw.Draw(s),32,73,72); s=s.crop(s.getbbox()); s.save(out+'sapin.png')
b=new(44,24); d=ImageDraw.Draw(b)
for x in(3,17,31): d.rectangle((x,5,x+6,23),'#7a4a40'); d.line((x,5,x,23),'#a86a54'); d.rectangle((x-1,3,x+7,5),'#EAF6FF')
for y in(10,17): d.rectangle((0,y,43,y+2),'#8a5a48'); d.line((0,y-1,43,y-1),'#EAF6FF')
b.save(out+'barriere.png')
c=new(16,16); d=ImageDraw.Draw(c); d.rectangle((0,3,15,15),'#c9434f'); d.line((0,15,15,15),'#8a2c3c'); d.line((15,3,15,15),'#8a2c3c'); d.rectangle((6,3,9,15),'#FFD166'); d.rectangle((0,0,15,3),'#EAF6FF'); d.line((0,4,15,4),'#c4d2ff'); d.rectangle((3,0,6,1),'#FFD166'); d.rectangle((9,0,12,1),'#FFD166'); c.save(out+'cadeau.png')
h=Image.new('RGBA',(64,64)); a=np.zeros((64,64,4),np.uint8); yy,xx=np.mgrid[-31.5:32,-31.5:32]; r=np.hypot(xx,yy); a[...,:3]=H('#FFD166'); a[...,3]=np.select([r<12,r<20,r<30],[90,55,26],0); Image.fromarray(a).save(out+'halo.png')
p=new(4,4); ImageDraw.Draw(p).rectangle((1,0,2,3),'#ffffff'); ImageDraw.Draw(p).rectangle((0,1,3,2),'#ffffff'); p.save(out+'grain.png')
