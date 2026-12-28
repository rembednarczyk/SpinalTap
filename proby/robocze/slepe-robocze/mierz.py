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
for naz,f in(('3D Builds','/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze/3db.vrm'),('Blender','/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze/blender.vrm')):
    o=Osoba(f); q=next(q for q in o.prym if q['mat']=='Mech_00'); k=o.kosci(q['skora']); L=o.poz['J_Bip_L_LowerArm']
    V=q['P'][q['T']].astype(float); wg=np.array([[k[j] for j in r] for r in q['J'][q['T'][:,0]]]); w=q['W'][q['T'][:,0]]
    dol=(np.where(wg=='J_Bip_L_LowerArm',w,0).sum(1)>.5); gora=(np.where(wg=='J_Bip_L_UpperArm',w,0).sum(1)>.5)
    print('==',naz,'trojkaty',len(V),'ramie',gora.sum(),'przedramie',dol.sum(),'inne',(~dol&~gora).sum())
    x=(V.reshape(-1,3)-L)*1000; ar=np.linalg.norm(np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]),axis=1)/2; print('  zdegenerowane',(ar<1e-9).sum(),'gabaryt mm',(x.max(0)-x.min(0)).round(1))
    for on,ax in(('os gry',OS),('os pion',np.array([0,1.,0]))):
        d=x@ax; r=np.linalg.norm(x-np.outer(d,ax),axis=1); m=(r<34)
        print('  ',on,'beben: r max (r<34)',r[m].max().round(1),'dlugosc wzdluz osi',(d[m].max()-d[m].min()).round(1))
        zn=-1  # jak w podgladzie; sprawdzone nizej kierunkiem dloni
        res={}
        for sg in(1,-1):
            hd=rot(o.poz['J_Bip_L_Hand'],90*sg,L,ax); res[sg]=hd[2]
        fr=1 if res[1]<res[-1] else -1  # przod modelu VRM0 to -z
        zle=[]; p0=None
        for a in range(0,126,1):
            R=rot(V[dol],a*fr,L,ax); h=np.concatenate([przec(V[gora],R),przec(R,V[gora])])
            if len(h):
                zle.append(a)
                rr=np.linalg.norm((h-L)-np.outer((h-L)@ax,ax),axis=1)*1000
                if a in(0,60,105) or (p0 is None): print('    kat',a,'przeciec',len(h),'odleglosc od osi mm %.0f-%.0f'%(rr.min(),rr.max())); p0=a
        print('    kolizje przy',zle[:3],'..',zle[-1:],'ile katow',len(zle),'| w 0-105:',sum(a<=105 for a in zle))
