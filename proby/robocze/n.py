from k import *
from m import st,a,L
import numpy as np
print('=====')
# ramy w wizji: pionowy szpros okna ciemnego
for x in range(893,906): print(x,[round(float(q),2) for q in L(a(v('zdobienia').crop((x,330,x+1,390))))[:,0][::12]])
def warm(i,r):
    x=np.asarray(i.crop(r).convert('HSV')).reshape(-1,3).astype(int); return 100*((x[:,0]>14)&(x[:,0]<38)&(x[:,2]>140)&(x[:,1]>70)).mean()
print('cieple pietra W',warm(v('prog'),(365,270,925,460)),'G',warm(g('koi'),(300,120,900,335)))
for n in ['zdobienia','prog','mega']:
    for s,i in(('W',v(n)),('G',g(n))):
        x=np.asarray(i.convert('HSV')).reshape(-1,3).astype(int)
        r=((x[:,0]>205)&(x[:,0]<240)&(x[:,1]>90)&(x[:,2]>180)).mean()*100
        print(n,s,'roz %.1f'%r)
def ink(i,r):
    l=L(a(i.crop(r)));return 100*(l<16/255).mean()
print('czern front kliniki W',ink(v('zdobienia'),(560,60,940,640)),'G',ink(g('zdobienia'),(570,60,950,640)))
import itertools
def edge(i,r):
    l=L(a(i.crop(r)));gx=np.abs(np.diff(l,axis=1))[:-1];gy=np.abs(np.diff(l,axis=0))[:,:-1];return 100*(np.maximum(gx,gy)>.12).mean()
print('krawedzie W mega lewa',edge(v('mega'),(290,200,560,600)),'W prawa',edge(v('mega'),(820,400,960,600)),'G wsch klinika',edge(g('ulica-wsch'),(245,180,385,470)),'G zach',edge(g('ulica-zach'),(885,150,1000,440)))
# ruch
k=[a(g('ruch-klinika-%d'%j)) for j in range(3)];u=[a(g('ruch-ulica-%d'%j)) for j in range(3)]
for nm,z in(('klinika',k),('ulica',u)):
    print(nm,'zmiana>40: %.1f%%'%(100*(np.abs(z[1]-z[0]).max(-1)>40).mean()),'druga roznica>192: %.2f%%'%(100*(np.abs(z[2]-2*z[1]+z[0]).max(-1)>192).mean()))
