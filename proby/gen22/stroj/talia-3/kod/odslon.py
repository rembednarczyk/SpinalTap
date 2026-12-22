"""Czy skóra głowy, uszy i porty nie wyszły spod włosów: widoczna skóra (piksele) i wzajemne zasłanianie w 24 kierunkach, przed i po."""
from gbr2 import raster,cam
import gbr2;from pokaz import *
def mapa(ps,yaw,pitch,n=700):
    V_,eye=cam(yaw,pitch,(0,1.47,.01),2.);f=n/(.34/2.);op=[p for p in ps if not p.mat.alpha];P,T,TM,Z,I,B=raster(op,V_,eye,f,n,n);g=np.array([1 if 'SKIN' in p.name else 2 if 'HAIR' in p.name else 3 for p in op]);o=np.zeros((n,n),int);m=I>=0;o[m]=g[TM[I[m]]];return o,Z,m
A,B_=[wczytaj(p) for p in sys.argv[1:3]];tot=0
from scipy import ndimage as nd
for pitch in(-10,15,45):
    for yaw in range(-180,180,30):
        a,za,ma=mapa(A,yaw,pitch);b,zb,mb=mapa(B_,yaw,pitch);k=(a==2)&(b==1);k2=nd.binary_opening(k,np.ones((3,3)));l,n=nd.label(k2);pos=[(int(c[0]),int(c[1]),int(s)) for c,s in zip(nd.center_of_mass(k2,l,range(1,n+1)),nd.sum(k2,l,range(1,n+1)))] if n else [];print(pitch,yaw,'nowa skóra px',k.sum(),'skupiska >=3px',k2.sum(),pos[:4],'ubyło skóry',((a==1)&(b==2)).sum(),'nowe tło w środku',(nd.binary_erosion(a>0,iterations=14)&(b==0)).sum())
