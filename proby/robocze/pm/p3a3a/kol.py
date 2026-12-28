import sys, numpy as np
from PIL import Image
# pola: ściana kliniki, Plaster, Koi (w kadrze prog), wzór
R={'zdobienia':{'klinika':(600,350,690,460),'klin2':(640,230,690,330),'plaster':(985,200,1025,280),'plaster2':(1000,405,1200,440)},
 'prog':{'koi':(505,250,540,330),'koi2':(420,250,460,340),'koi3':(585,300,615,350)},
 'wzor-zdobienia':{'klinika':(630,340,665,440),'plaster':(1010,190,1080,300),'plaster2':(1180,330,1260,440)},'wzor-prog':{'koi':(0,0,1,1)}}
def st(a):
    a=a.reshape(-1,3).astype(float); l=a@[.2126,.7152,.0722]; o=np.argsort(l); n=len(l)//5
    f=lambda c:(1-c.min()/c.max(), c[2]/max(c[0],1))
    d,h=a[o[:n]].mean(0),a[o[-n:]].mean(0)
    return f'med {np.median(l):5.1f} std/sr {l.std()/l.mean():.2f} p90/p10 {np.percentile(l,90)/np.percentile(l,10):.2f} | ciemne {d.round().astype(int)} S {f(d)[0]:.2f} B/R {f(d)[1]:.2f} | jasne {h.round().astype(int)} S {f(h)[0]:.2f}'
for x in sys.argv[1:]:
    p,k=x.split('@'); im=np.array(Image.open(p).convert('RGB'))
    for n,(a,b,c,d) in R[k].items(): print(p.split('/')[-2],k,n,st(im[b:d,a:c]))
