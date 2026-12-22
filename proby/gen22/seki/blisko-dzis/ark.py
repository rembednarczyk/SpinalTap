"""Arkusze. python3 -I ark.py obieg v3 1"""
import sys,os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import lib,time,pickle
import gbr
from gbr import *
import buduj
from vrmio import parts,SRC
gbr.TONES.update(skinF=(hx('#a6706d'),hx('#784c58')),hairF=(hx('#8088a4'),hx('#5c6480')))
HB=os.path.dirname(os.path.abspath(__file__))+'/'
YC=dict(dzis=1.465,v1=1.465,v2=1.468,v3=1.472)
def load(n,morph=None,**k):
    if n=='dzis': return parts(SRC,morph,**k)
    return parts(HB+f'{n}.vrm',morph,over=pickle.load(open(HB+f'{n}.pkl','rb')),**k)
if __name__=='__main__' and sys.argv[1]=='obieg':
    n,i=sys.argv[2:4];t=time.time();print(buduj.make(n)[2],time.time()-t,flush=True);ps=load(n);y=YC[n]
    I=[render(ps,a,size=560,ss=2,target=(0,y,-.01)) for a in(0,35,90)]+[render(ps,0,size=560,ss=2,h=.19,target=(0,y-.03,-.01)),render(ps,28,size=560,ss=2,h=.19,target=(0,y-.03,-.01)),render(ps,0,size=560,ss=2,h=.26,target=(0,y-.02,-.01),game=True)]
    sheet(I,3,HB+f'obiegi/{n}_{i}.png',[f'{n} obieg {i}: przód','trzy czwarte','bok','zbliżenie','zbliżenie 3/4','cieniowanie jak w grze']);print(time.time()-t)
