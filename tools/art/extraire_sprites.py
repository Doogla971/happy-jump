# découpe chaque personnage de la planche, réduit sur une grille 48x48, palette limitée, fond transparent
from PIL import Image
import numpy as np
from collections import deque
b=np.asarray(Image.open('references/planche-3-personnages-sprites.png').convert('RGB')).astype(int)
BG=np.array([12,14,44])
def cut(x0,y0,x1,y1,H,W=None,keep=1,th=42,hole=0):
    c=b[y0:y1,x0:x1]; bg=np.median(np.concatenate([c[0],c[-1],c[:,0],c[:,-1]]),0)
    d=np.abs(c-bg).sum(2); near=d<th
    h,w=near.shape; out=np.zeros((h,w),bool); q=deque()
    for i in range(h):
        for j in (0,w-1): q.append((i,j))
    for j in range(w):
        for i in (0,h-1): q.append((i,j))
    while q:
        i,j=q.popleft()
        if 0<=i<h and 0<=j<w and not out[i,j] and near[i,j]:
            out[i,j]=1; q.extend(((i+1,j),(i-1,j),(i,j+1),(i,j-1)))
    fg=~out
    if hole: fg&=~near
    # composantes
    lab=np.zeros((h,w),int);n=0;sz=[0]
    for i in range(h):
        for j in range(w):
            if fg[i,j] and not lab[i,j]:
                n+=1;s=0;q=deque([(i,j)]);lab[i,j]=n
                while q:
                    a,e=q.popleft();s+=1
                    for u,v in((a+1,e),(a-1,e),(a,e+1),(a,e-1)):
                        if 0<=u<h and 0<=v<w and fg[u,v] and not lab[u,v]: lab[u,v]=n;q.append((u,v))
                sz.append(s)
    order=np.argsort(sz)[::-1][:keep]
    fg=np.isin(lab,[o for o in order if sz[o]>60])
    ys,xs=np.where(fg); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    c=c[y0:y1,x0:x1];fg=fg[y0:y1,x0:x1]; s=(y1-y0)/H; Wn=max(1,round((x1-x0)/s))
    r=np.zeros((H,Wn,4),np.uint8)
    for i in range(H):
        for j in range(Wn):
            ya,yb=int(i*s),max(int(i*s)+1,int((i+1)*s)); xa,xb=int(j*s),max(int(j*s)+1,int((j+1)*s))
            m=fg[ya:yb,xa:xb]
            if m.mean()>=.5:
                p=c[ya:yb,xa:xb][m]; r[i,j,:3]=p[np.abs(p-np.median(p,0)).sum(1).argmin()]; r[i,j,3]=255
    return Image.fromarray(r)
def quant(ims,n):
    px=np.concatenate([np.asarray(i)[np.asarray(i)[...,3]>0][:,:3] for i in ims])
    pal=Image.fromarray(px[None].astype(np.uint8)).quantize(n,method=0,kmeans=3)
    o=[]
    for i in ims:
        a=np.asarray(i); q=np.asarray(i.convert('RGB').quantize(palette=pal,dither=0).convert('RGB')); o.append(Image.fromarray(np.dstack([q,a[...,3]])))
    return o
S=dict(
 idle=(34,565,126,712,46),walk1=(160,565,262,712,46),walk2=(288,565,386,712,46),jump=(402,533,502,678,45),land=(528,576,620,708,42),
 win=(660,556,768,702,46),face=(322,228,430,420,46),dos=(602,228,706,420,46))
P={k:cut(*v) for k,v in S.items()}
q=quant(list(P.values()),22); P=dict(zip(P,q))
O=dict(tic=(762,215,936,412,30),tic2=(990,205,1078,305,24),luma=(1172,243,1332,392,32),luma2=(1392,215,1482,296,26),
 neige=(830,538,972,714,48),nuage=(980,590,1108,684,24),lanterne=(1130,560,1206,700,36),fille=(1385,556,1515,710,46),gars=(1255,548,1378,710,46))
X=dict(luma=dict(th=170),luma2=dict(th=170),lanterne=dict(th=60,hole=1),gars=dict(th=18),fille=dict(th=18))
O={k:quant([cut(*v,**X.get(k,{}))],18)[0] for k,v in O.items()}
G={}
j,i=P['jump'],P['idle']; f=Image.new('RGBA',(33,46)); f.alpha_composite(j.crop((0,0,31,31)),(1,0)); f.alpha_composite(i.crop((8,33,29,46)),(8,31)); P['fall']=f
for k,x in zip('rouge orange jaune vert cyan violet or'.split(),(94,217,337,456,573,695,823)):
    G[k]=quant([cut(x-42,858,x+42,942,20,th=200)],7)[0]
import pickle; pickle.dump(dict(P=P,O=O,G=G),open('spr.pkl','wb'))
W=Image.new('RGBA',(520,170),(38,59,112,255)); x=4
for im in P.values(): W.alpha_composite(im,(x,4+48-im.height)); x+=im.width+8
x=4
for im in O.values(): W.alpha_composite(im,(x,60+48-im.height)); x+=im.width+6
x=4
for im in G.values(): W.alpha_composite(im,(x,120)); x+=26
W.resize((1560,510),0).save('sheet.png'); print({k:i.size for d in(P,O,G) for k,i in d.items()})
