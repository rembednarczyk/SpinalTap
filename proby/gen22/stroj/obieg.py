"""python obieg.py A 1"""
import sys,time,importlib;t=time.time()
from zloz import *;n,i=sys.argv[1:3];m=importlib.import_module('w'+n);p,k=m.buduj();print('bryły',round(time.time()-t,1));zloz(n,p,k)
from pokaz import *
ps=laduj(n);RK=lambda a:Ry(-a)@KEY
def R(f,a,**k): return f(ps,a,key=RK(a) if abs(a)>90 else KEY,**k)
I=[R(cala,a) for a in(0,35,90,180)];sheet(I,4,H+f'obiegi/{n}_{i}_cala.png',['przód','3/4','bok','tył'])
I=[R(pas,a) for a in(0,35,180)];sheet(I,3,H+f'obiegi/{n}_{i}_pas.png',['przód','3/4','tył']);print(round(time.time()-t,1))
