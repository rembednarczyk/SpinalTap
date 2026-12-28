import sys,time,json
R='/home/user/SpinalTap/.claude/worktrees/mori-cialo/tools/blender/'
sys.path[:0]=[R+'garments',R+'characters']
import numpy as np
import garmentbuild as gb, gcard, karta, hands, neckseam, finish, tailor, copy
t=time.time(); say=lambda n: print(n, round(time.time()-t,2))
card=karta.wczytaj(R+'characters/chars/mori/karta.json')
E,G,M=(gcard.read(k) for k in ('elements','garments','materials'))
glb,body,who=gb.figure(card,'/tmp/claude-0/s/999399459739/scratchpad/0132-e4/glowa.vrm'); say('figure')
print(hands.fitted(glb,body)); say('hands')
sewn=[];worn=[]
for k in ('koszula','buty','spodnie'):
    m=tailor.dress(who,G[k],E,M,who.card,worn); sewn.append((G[k],m)); worn+=m.values(); say(k)
s=neckseam.sewn(glb,body,finish.face_of(glb),gb.over_neck(sewn)); say('seam')
sk,left,said=gb.cut_away(who,sewn,body,False); say('cut')
np.set_printoptions(precision=4,suppress=True,linewidth=200)
ns=neckseam
print('--- szyja')
hp,hn,hw=s['head']; low=s['low']; f=finish.face_of(glb); p0=glb.array(f['attributes']['POSITION']).astype(float)
mv=np.linalg.norm(hp-p0,axis=1)
print('ruszone najwyzej', p0[mv>1e-6][:,1].max(), 'nieruszone najnizej', p0[mv<=1e-6][:,1].min(), 'low',low.sum())
t=glb.array(f['indices']).reshape(-1,3).astype(int)
used=np.unique(t); lowu=used[low[used]]
ys=np.unique(p0[lowu][:,1].round(4)); print('rzedy',len(ys),ys)
lev=p0[lowu][:,1]
# okraglosc: k
one_k=np.clip((ns.TOP-p0[lowu][:,1])/(ns.TOP-p0[used][:,1].min()),0,1)
r=np.hypot(hp[lowu][:,0],hp[lowu][:,2]-.0); 
for a,b in ((0,.1),(.1,.2),(.2,.35),(.35,.5),(.5,.7),(.7,.9),(.9,1.01)):
    m=(one_k>a)&(one_k<=b)
    if m.any(): print(a,b,m.sum(),'y',hp[lowu][m][:,1].mean(),'dy',(hp[lowu][m][:,1]-p0[lowu][m][:,1]).mean(),'|x|',np.abs(hp[lowu][m][:,0]).max(),'r',r[m].mean())
cl=gb.over_neck(sewn)
from panels import lent
at,n,_=lent(hp[lowu],*cl); d=((hp[lowu]-at)*n).sum(1); far=np.linalg.norm(hp[lowu]-at,axis=1); print('pod koszula',np.sort(d[far<.05])[-8:], far.min())
bp,bn,bw,buv,bt=s['body']; print('pas',len(bt),np.abs(bp[bt][:,:,0]).max(), np.sort(np.unique(np.abs(bp[bt][:,:,0]).max(1).round(4)))[-3:], 'y',bp[bt][:,:,1].min(),bp[bt][:,:,1].max())
hole=np.array([body.points[q[0]] for q in s['loop']]); print('petla ciala',len(hole),np.abs(hole[:,0]).max())
sz=len(bp)-len(hole); ring=bp[:sz]; print('ring',sz,'r do petli: |x|max',np.abs(ring[:,0]).max(),'y',ring[:,1].mean(), 'hole y',hole[:,1].mean())
print('--- buty')
b=dict(sewn[1][1]); P=np.concatenate([e.p for k,e in b.items() if k.endswith('_R')]); print('bbox',P.min(0),P.max(0))
for k,e in b.items(): print(k,len(e.p),len(e.t),e.p.min(0),e.p.max(0),'edge',e.edge.min(),e.edge.max())
import shoes
at={k: np.abs(who.s.at[k])*[1,1,0]+who.s.at[k]*[0,0,1] for k in ('LowerLeg','Foot','ToeBase')}; print({k:v for k,v in at.items()})
g,(wx,wz,lift,al)=shoes.last(at,E['przyszwa']['kroj'],.02); print('last',g.shape,'top',g[-1].min(0),g[-1].max(0),'welt',g[0].min(0),g[0].max(0),'lift',lift.max()); 
u=np.concatenate([e.p for k,e in b.items() if k in('przyszwa_R','cholewka_R','gumka_R')]); 
from scipy.spatial import cKDTree
d,_=cKDTree(g.reshape(-1,3)).query(u); print('odsuniete od kopyta',(d>1e-6).sum(), u[d>1e-6][:,1].min() if (d>1e-6).any() else None, d.max())
S=who.s.p; q=S[(S[:,0]>0)&(S[:,1]>.1)&(S[:,1]<.18)&(S[:,0]<.2)]; at_,n_,_=lent(q,u*0+u, np.concatenate([e.t+o for e,o in zip([b[k] for k in('przyszwa_R','cholewka_R','gumka_R')],np.cumsum([0]+[len(b[k].p) for k in('przyszwa_R','cholewka_R')]))]), np.zeros((len(u),1))); dd=((q-at_)*n_).sum(1); print('skora pod skora buta mm',np.sort(dd)[-6:]*1000,len(q))
print('--- dlonie'); print({k:body.joints[k] for k in body.joints if '_R_' in k and any(x in k for x in('Hand','Index','Middle'))}); print(body.points[np.unique(body.t)][:,0].max())
print('skora najnizej',min(body.points[t_][:,:,1].min() for t_ in left), 'but top',max(e.p[:,1].max() for e in b.values()))
