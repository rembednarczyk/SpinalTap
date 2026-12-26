import sys,numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as G
W=np.array([.2126,.7152,.0722]); R='/tmp/claude-0/s/999399459739/scratchpad/'
def A(p): return np.asarray(Image.open(p).convert('RGB'))/255.
def rg(p,b):
    a=A(p)*255; a=np.stack([G(a[...,i],2) for i in range(3)],2); x,y,X,Y=b; a=a[y:Y,x:X]; r=(a[...,0]+4)/(a[...,1]+4); l=a@W; return f"R/G {r.mean():.2f} rozrzut {r.std():.3f} jasn {l.mean()/255:.3f} zm {l.std()/l.mean():.2f}"
def zm(p,pts):
    l=G(A(p)@W,.8); im=Image.new('L',(1280,720)); ImageDraw.Draw(im).polygon(pts,fill=1); q=l[np.asarray(im)>0]; return q.mean(),q.std()/q.mean()
def tab(p):
    pts=[(855,352),(1178,277),(1184,322),(858,382)]
    a=A(p)*255; im=Image.new('L',(1280,720)); ImageDraw.Draw(im).polygon(pts,fill=1); m=np.asarray(im)>0; l=a@W; lq=l[m]; bg=lq<np.percentile(lq,60)+4; q=np.stack([G(a[...,i],1.5) for i in range(3)],2)[m][bg]; r=(q[:,0]+4)/(q[:,1]+4); return f"R/G rozrzut {r.std():.3f} jasn zm {lq[bg].std()/lq[bg].mean():.2f}"
def sp(p,b):
    a=A(p)*255; a=np.stack([G(a[...,i],1.5) for i in range(3)],2); l=a@W; t=l/(G(l,20)+1e-6); x,y,X,Y=b; l=l[y:Y,x:X]; return f"{l.mean()/255:.3f}/{l.std()/l.mean():.3f}/{t[y:Y,x:X].std():.3f}"
def rb(p):
    a=A(p); l=a@W; m=(l>=.06)&(l<.12); c=a[m].mean(0); return f"R/B {c[0]/c[2]:.2f} G/B {c[1]/c[2]:.2f} cien {100*(l<.12).mean():.1f} czern {100*(l<.04).mean():.1f}"
dirs=sys.argv[1:]
import os
def each(k,f):
    for d in dirs:
        q=f"{d}/{k}.png"
        if os.path.exists(q): print(' ',k,os.path.basename(d),f(q))
for n,k,bs in [('Kowalska','kowalska',[(20,200,150,500),(1120,360,1235,480),(1095,180,1210,280)]),('Kowalska dzien','kowalska-dzien',[(20,200,150,500),(1120,360,1235,480),(1095,180,1210,280)]),('Setka dzien','pierzeja-dzien',[(1080,90,1140,220),(735,190,800,260)]),('Setka noc','pierzeja',[(1080,90,1140,220),(735,190,800,260)]),('klinika','zdobienia',[(755,240,800,300),(925,250,945,400),(1195,190,1225,330)]),('klinika dzien','zdobienia-dzien',[(755,240,800,300),(925,250,945,400),(1195,190,1225,330)])]:
    for b in bs: print('1',n,b); each(k,lambda q:rg(q,b))
for k in ['zdobienia','zdobienia-dzien']:
    print('2 opaski (jasnosc, zmiennosc): prawa, gorna | mur')
    each(k,lambda q:' | '.join('%.3f %.3f'%zm(q,p) for p in ([(913,345),(918,345),(922,424),(917,424)],[(840,206),(906,192),(906,197),(840,211)],[(928,345),(938,345),(940,424),(930,424)])))
print('3 dachy'); each('dachy',lambda q:' '.join(sp(q,b) for b in [(200,630,320,665),(510,540,570,580),(500,640,540,690),(1140,690,1270,712),(1140,600,1270,640)]))
print('4 cien'); [each(k,rb) for k in ['dachy','zdobienia','mega','prog']]
print('5 tablica'); each('pierzeja-dzien',tab); each('pierzeja',tab)
