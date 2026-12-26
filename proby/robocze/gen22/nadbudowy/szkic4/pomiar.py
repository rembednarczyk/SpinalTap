"""Wspólna miara światła nadbudów: ta sama dla wzoru i szkicu."""
import numpy as np, colorsys
from PIL import Image, ImageDraw, ImageFilter
from collections import deque
PROG=130   # najjaśniejszy kanał: poniżej są ściany i niebo wzoru, powyżej szyby, łuki, neon
def skupiska(m,mostek):
    """Skupiska po domknięciu szprosów i ram (mostek px); zwraca listę pól świecących pikseli, malejąco."""
    d=np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(mostek|1)))>0
    H,W=m.shape;s=np.zeros(m.shape,bool);o=[]
    for y,x in zip(*np.nonzero(m)):
        if s[y,x]:continue
        q=deque([(y,x)]);s[y,x]=True;n=0
        while q:
            a,b=q.popleft();n+=m[a,b]
            for c,e in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if 0<=c<H and 0<=e<W and d[c,e] and not s[c,e]:s[c,e]=True;q.append((c,e))
        o.append(int(n))
    return sorted(o,reverse=True)
def barwy(px):
    k=dict(ciepła=0,róż=0,cyjan=0,zieleń=0,biel=0)
    for r,g,b in px[::max(1,len(px)//4000)]:
        h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255);h*=360
        n='biel' if s<.18 else 'ciepła' if h<75 else 'zieleń' if h<160 else 'cyjan' if h<250 else 'róż' if h<345 else 'ciepła'
        k[n]+=1
    t=sum(k.values()) or 1
    return {a:round(100*b/t) for a,b in k.items() if b}
def dom(rgb,m,skala=1.):
    """rgb: obraz, m: maska nadbudowy. skala: px na metr wobec wzoru."""
    mx=rgb.max(2);L=rgb@np.array([.299,.587,.114]);s=m&(mx>PROG);c=skupiska(s,round(9*skala)) if s.any() else []
    n=int(m.sum());sw=int(s.sum())
    return dict(pole=n,swieci=sw,udzial=100*sw/max(1,n),skup=100*(c[0] if c else 0)/max(1,sw),skup3=100*sum(c[:3])/max(1,sw),ile=sum(x>=.03*sw and x>=12 for x in c),sciana=float(np.median(L[m&~s])) if n>sw else 0,swiatlo=float(np.median(L[s])) if sw else 0,barwy=barwy(rgb[s]))
def poligon(sz,pts):
    i=Image.new('L',sz);d=ImageDraw.Draw(i)
    for p in pts:d.polygon(p,fill=255)
    return np.asarray(i)>0
