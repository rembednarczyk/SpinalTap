import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
import colorsys
W='../wizja/shots/pelna-moc-%s.png'
# okna gładkiej ściany bez okien i listew; zmienność lokalna jasności (std/średnia po odjęciu gradientu sigma 24) i odcienia
S={'wizja':[('zdobienia',(1092,250,1160,330)),('zdobienia',(985,250,1010,420)),('mega',(168,350,205,440)),('mega',(400,250,470,330)),('mega',(480,300,560,480)),('prog',(470,360,520,372))],
 'gra':[('zdobienia-22',(757,170,825,250)),('zdobienia-22',(1110,240,1170,290)),('zdobienia-22',(925,250,955,430)),('mega-22',(184,440,240,480)),('mega-22',(340,420,372,470)),('mega-22',(505,300,560,480)),('prog-22',(645,370,685,430)),('prog-22',(420,380,465,430)),('prog-22',(240,360,300,440)),('m0',(745,20,860,90)),('m0',(990,170,1015,215))]}
def st(p,b):
    a=np.asarray(Image.open(p).convert('RGB')).astype(float);l=a@np.array([.2126,.7152,.0722]);x,y,X,Y=b
    r=l/(G(l,24)+1);ll=l[y:Y,x:X];rr=r[y:Y,x:X];c=a[y:Y,x:X]
    rb=(c[...,0]+4)/(c[...,2]+4)
    return 'jasn %5.1f std/sr %.3f lok %.3f R/B sr %.2f std %.3f'%(ll.mean(),ll.std()/ll.mean(),rr.std(),rb.mean(),rb.std())
for k,b in S['wizja']: print('wizja',k,b,st(W%k,b))
for k,b in S['gra']: print(k,b,'\n  przed',st(f'przed/{k}.png',b),'\n  po   ',st(f'po/{k}.png',b))
