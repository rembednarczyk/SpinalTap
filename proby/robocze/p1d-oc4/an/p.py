import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
from m import A,W,V,F,S
O=lambda v,k:S+f'p1d-oc4/{v}/{k}.png'
def c(p,b,s=0):
    a=A(p)*255
    if s: a=np.stack([G(a[...,i],s) for i in range(3)],2)
    x,y,X,Y=b; return a[y:Y,x:X]
def rg(p,b):
    a=c(p,b,2); r=(a[...,0]+4)/(a[...,1]+4); l=a@W; return f"R/G sr {r.mean():.2f} rozrzut {r.std():.3f} zakres5-95 {np.percentile(r,95)-np.percentile(r,5):.2f} jasn {l.mean()/255:.3f} rozrzut jasn {l.std()/l.mean():.2f}"
print('== 1 laty')
for n,k,b in [('Kowalska noc lewa','kowalska',(20,200,150,500)),('Kowalska noc prawa','kowalska',(1120,360,1235,480)),('Kowalska noc prawa2','kowalska',(1095,180,1210,280)),('Kowalska dzien lewa','kowalska-dzien',(20,200,150,500)),('Kowalska dzien prawa','kowalska-dzien',(1120,360,1235,480)),('Kowalska dzien prawa2','kowalska-dzien',(1095,180,1210,280)),('Setka z bliska dzien','pierzeja-dzien',(1080,90,1140,220)),('Setka z bliska noc','pierzeja',(1080,90,1140,220)),('Setka dzien 770','pierzeja-dzien',(735,190,800,260))]:
    for v in('przed','po'): print(n,v,rg(O(v,k),b))
for n,k,b in [('wizja klinika','zdobienia',(1092,250,1160,330)),('wizja fiolet','zdobienia',(1190,200,1240,420)),('wizja mega L','mega',(168,350,205,440)),('wizja mega L2','mega',(480,300,560,480)),('wizja mega Setka','mega',(1085,220,1110,430)),('wizja mega Setka2','mega',(1080,440,1130,640))]: print(n,rg(V(k),b))
for v in('przed','po'): print('klinika dzien sasiad',v,rg(F(v,'zdobienia-dzien'),(1195,190,1225,330)))
print('== 3 czern prawej pierzei')
from PIL import ImageDraw
def poly(p,pts):
    im=Image.new('L',(1280,720)); ImageDraw.Draw(im).polygon(pts,fill=1); m=np.asarray(im)>0; l=A(p)@W; q=l[m]; return f"<0.04 {100*(q<.04).mean():.0f}%  mediana {np.median(q):.3f}"
P=[(935,150),(1280,0),(1280,240),(935,455)]
for v in('przed','po'): print('mega',v,poly(F(v,'mega'),P))
print('mega wizja',poly(V('mega'),P)); print('r2',poly(S+'ocena-p1d1-r2/po/mega-22.png',P)); print('r3',poly(S+'ocena-p1d1-r3/po/mega-22.png',P))
P2=[(560,190),(1280,0),(1280,240),(560,370)]
for v in('przed','po'): print('pierzeja z bliska',v,poly(O(v,'pierzeja'),P2))
print('== 4 dachy (rozrzut jasnosci po wygladzeniu)')
def sp(p,b):
    a=c(p,b,1.5); l=a@W; t=l/(G(l,20)+1e-6); return f"jasn {l.mean()/255:.3f} rozrzut {l.std()/l.mean():.3f} lok {t.std():.3f}"
for v in('przed','po'):
    for b in [(200,630,320,665),(510,540,570,580),(500,640,540,690),(1140,690,1270,712),(1140,600,1270,640)]: print('dachy',v,b,sp(F(v,'dachy'),b))
for b in [(210,640,280,680),(500,565,560,583),(1040,680,1140,712),(850,575,900,600)]: print('dachy wizja',b,sp(V('dachy'),b))
