import sys; sys.path[:0]=['tools/blender/characters','tools/blender/garments']
import numpy as np, json
import garmentbuild as gb, bodymeasure as bm, bodybuild, collar
from glb import Glb
from panels import places, loops
card=gb.karta.wczytaj('tools/blender/characters/chars/mori/karta.json')
glb,body,who=gb.figure(card,'/tmp/claude-0/s/999399459739/scratchpad/0132-e4/glowa.vrm')
q=next(q for q in glb.json['meshes'][0]['primitives'] if 'SKIN' in glb.json['materials'][q['material']]['name'])
p=glb.array(q['attributes']['POSITION']).astype(float); t=glb.array(q['indices']).reshape(-1,3).astype(int)
at=places(p); one=np.zeros((at.max()+1,3)); one[at]=p
for l in loops(at[t]):
    r=one[l]; print(len(l),r.min(0).round(3),r.max(0).round(3))
l=min(loops(at[t]),key=lambda l:one[l,1].mean()); r=one[l]; c=r.mean(0); print('c',c.round(4))
s=who.s
sp=who.field(who.s0.p + gb.tailor.dropped(who, who.s0.p))
d=r-c; a=np.arctan2(d[:,0],d[:,2]); R=np.hypot(d[:,0],d[:,2])
D=sp-c; A=np.arctan2(D[:,0],D[:,2]); RR=np.hypot(D[:,0],D[:,2])
for k in range(-6,6):
    w=k*np.pi/6; i=np.argmin(abs((a-w+np.pi)%(2*np.pi)-np.pi)); m=(abs((A-w+np.pi)%(2*np.pi)-np.pi)<.2)&(RR<R[i]+.05)&(sp[:,1]>1.25)&(sp[:,1]<1.5)
    print(k*30,'ring r',R[i].round(3),'y',r[i,1].round(3),'body r,y',[(x.round(3),y.round(3)) for x,y in sorted(zip(RR[m],sp[m,1]))][-14:])
print('---')
ax=np.array([0,0,.012]); 
def prof(P,T,w,ylo,yhi):
    # radius of surface at angle w by height
    out=[]
    e1=np.array([np.sin(w),0,np.cos(w)]); side=np.array([np.cos(w),0,-np.sin(w)])
    sd=(P-ax)@side; rr=(P-ax)@e1; res=[]
    for i,j in ((0,1),(1,2),(2,0)):
        a,b=T[:,i],T[:,j]; m=(sd[a]>0)!=(sd[b]>0); a,b=a[m],b[m]; k=sd[a]/(sd[a]-sd[b]); res.append(np.column_stack([P[a,1]*(1-k)+P[b,1]*k, rr[a]*(1-k)+rr[b]*k]))
    x=np.concatenate(res); x=x[(x[:,1]>0)&(x[:,0]>ylo)&(x[:,0]<yhi)&(x[:,1]<.13)]; return x[np.argsort(x[:,0])]
ht=t[one[at[t]][:,:,1].min(1)<1.49]
for k in range(0,7):
    w=k*np.pi/6
    h=prof(one,at[ht],w,1.35,1.48); b=prof(sp,s.t,w,1.33,1.50)
    print(k*30,'head',[(round(y,3),round(r,3)) for y,r in h[::2]]); print('   body',[(round(y,3),round(r,3)) for y,r in b[::2]])
    coll=[e for e in ()]
