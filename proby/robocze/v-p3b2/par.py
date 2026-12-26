from PIL import Image
import numpy as np
from scipy.ndimage import shift as sh
A,B=[np.asarray(Image.open(f'po/par{i}-22.png').convert('RGB')).astype(float) for i in (0,1)]
def reg(b,rng=(10,45)):
    x0,y0,x1,y1=b; P=A[y0:y1,x0:x1]; best=[]
    for s in (1,-1):
        for d in np.arange(rng[0],rng[1],.05):
            i=int(np.floor(s*d)); f=s*d-i
            Q=B[y0:y1,x0+i:x1+i]*(1-f)+B[y0:y1,x0+i+1:x1+i+1]*f
            if Q.shape!=P.shape: continue
            best.append((np.abs(Q-P).mean(),s*d))
    return min(best)
f=360/np.tan(np.radians(31))
for n,b in {'luk P szpros':(698,190,714,245),'luk P lampa z=1.9':(722,249,744,262),'luk P tyl: plafony sufitu':(716,112,746,150),'luk P tyl: polka':(735,276,742,292),'luk L tyl: naroznik':(312,150,334,230),'fas P rama lewa':(784,455,792,490),'fas P szpros':(806,455,816,490),'fas P rama prawa':(830,455,842,490),'fas P klosz lewa kraw':(796,436,806,454),'fas P klosz prawa':(814,436,826,454),'fas P zaslona prawa':(818,460,828,490),'fas L rama':(258,430,266,480),'fas L kotara':(278,440,287,480),'fas L polka':(268,455,280,490)}.items():
    e,d=reg(b); print(f'{n}: przesuniecie {d:.1f}px, odleglosc {f*.5/abs(d):.2f} m, blad {e:.1f}')
