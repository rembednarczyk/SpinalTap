import sys
from pokaz import *
import numpy as np
O=H+'ocena-postac/'
P={}
for n in('dzis','v2'):
    ps=laduj(n)
    print(n,[(p.name,len(p.T)) for p in ps])
    P[n]=[p for p in ps if 'HAIR' not in p.name.upper() and 'Acces' not in p.name]
R=lambda n,a:render(P[n],a,size=620,ss=2,target=(0,TY[n],0),dist=2.,h=.30,sbox=1.1,bias0=.005,inkw=.8)
TY={}
for n in P:
    v=np.concatenate([p.P for p in P[n] if 'EYE' in p.name or 'Eye' in p.name]);TY[n]=float(v[:,1].mean())-.03;print(n,'oczy y',v[:,1].min(),v[:,1].max())
sheet([R(n,a) for n in P for a in(0,35,90)],3,O+'twarz.png',[f'{n} {a}' for n in('dzis','v2 (Seki 2)') for a in(0,35,90)])
