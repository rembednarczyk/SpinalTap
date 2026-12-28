import sys,struct,math
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/mods')
import numpy as np
from zapis import Osoba
b=open('/tmp/claude-0/s/999399459739/scratchpad/lokiec-3dbuilds/lokiec.stl','rb').read(); n=struct.unpack_from('<I',b,80)[0]
s=np.frombuffer(b,np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),n,84)['v'].reshape(-1,3)
print('STL',n,'rozmiar pliku ok',len(b)==84+50*n,'gabaryt mm',(s.max(0)-s.min(0)).round(1))
OS=np.array([0,.9915,.1302]); OS/=np.linalg.norm(OS)
def rot(v,k,o,ax):
    k=math.radians(k); v=v-o; return v*math.cos(k)+np.cross(ax,v)*math.sin(k)+(v@ax)[...,None]*ax*(1-math.cos(k))+o
def przec(A,B):
    o=A.reshape(-1,3); e=np.roll(A,-1,1).reshape(-1,3)-o; ile=np.zeros(len(A),int); hit=[]
    for t in B:
        e1,e2=t[1]-t[0],t[2]-t[0]; h=np.cross(e,e2); a=h@e1; ok=abs(a)>1e-16; f=np.where(ok,1/np.where(ok,a,1),0)
        ss=o-t[0]; u=f*(ss*h).sum(1); q=np.cross(ss,e1); v=f*(q*e).sum(1); w=f*(q@e2)
        x=ok&(u>0)&(v>0)&(u+v<1)&(w>1e-6)&(w<1-1e-6)
        if x.any(): hit.append(o[x]+e[x]*w[x][:,None])
    return np.concatenate(hit) if hit else np.zeros((0,3))
