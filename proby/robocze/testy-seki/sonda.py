import sys; sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/seki-testy-ci/tools/blender/characters/test')
from test_wardrobe import *
mut=sys.argv[1] if len(sys.argv)>1 else ''
rest=game().parts[f'reszta {BODY}']
f,m=RUNS['Accessory_01']; mk=wardrobe.piece(rest,slice(f,f+m)); k=pieces(mk)
print('znaki', [(round(mk.p[mk.t[k==i]][:,:,1].min(),3),round(mk.p[mk.t[k==i]][:,:,1].max(),3),int((k==i).sum())) for i in np.unique(k)])
if mut=='fork': wardrobe.fork=lambda p: np.ones((len(p),3))
import time; t=time.time()
fig=sewn('spodnie','buty','kurtka'); print('szycie',time.time()-t)
dol=game().parts['dol']; kd=pieces(dol); main=np.bincount(kd).argmax()
cl=garment(fig,'spodnie')[0]; was=wardrobe.piece(dol,kd==main); pouch=wardrobe.piece(dol,kd!=main)
# fork
p=was.p; sel=(np.abs(p[:,0])<.04)&(p[:,2]<-.045)&(p[:,1]>.745)&(p[:,1]<.86)
d=[]
for a in p[sel]:
    near=np.abs(cl.p[:,1]-a[1])<.03
    d.append(np.linalg.norm(cl.p[near][:,[0,2]]-a[[0,2]],axis=1).min())
d=np.array(d); print('krok',sel.sum(),d.max()*1000,np.percentile(d,90)*1000)
# pouch
ki=pieces(cl); size=np.bincount(ki)
print('kieszen kawalki', len(np.unique(kd))-1, len(pouch.t), pouch.p.min(0),pouch.p.max(0))
d,_=cKDTree(cl.p).query(pouch.p); print('kieszen ruch mm',np.percentile(d,[0,50,90,100])*1000)
b=garment(fig,'buty')[0]; f,m=RUNS['Shoes_01']; bw=wardrobe.piece(rest,slice(f,f+m))
for n,q in (('bylo',bw),('jest',b)):
    kk=pieces(q); print(n,[(round(q.p[q.t[kk==i]][:,:,1].min(),4),round(q.p[q.t[kk==i]][:,:,1].max(),4),int((kk==i).sum())) for i in np.unique(kk)])
sk=skin(fig); mid=leg(*sk,.21); turns=np.linspace(-np.pi,np.pi,36,endpoint=False)
for y in (.236,.225,.215,.205,.200,.195,.190,.185,.175,.165,.150,.145,.140,.135,.130,.125,.12,.11,.10):
    far,near=reach(b.p,b.t,y,mid,turns); print(y,np.nanmedian(far-near).round(5),end=' ; ')
print()
j=garment(fig,'kurtka'); print('kurtka',[(len(q.t)) for q in j])
top=game().parts['gora']; kt=pieces(top); mw=wardrobe.piece(top,kt==np.bincount(kt).argmax())
own,at=sewing.welded(mw.p); r=np.unique(sewing.rims(own[mw.t])); rp=mw.p[at][r]; rp=rp[rp[:,1]<1.]
low=np.median(rp[:,1]); print('dol',low,rp[:,1].min(),rp[:,1].max(),len(rp), 'najnizej', mw.p[:,1].min())
far=rp[np.abs(rp[:,0])>.08]; c=split_up(j[0])[0]
dd,i=cKDTree(c.p[:,[0,2]]*[1,1]).query(far[:,[0,2]],3); print('rab', (c.p[i][:,:,1]-low).round(4)[:12].tolist(), dd[:5].round(5).tolist())
