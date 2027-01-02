import sys,time;sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/test')
import test_wardrobe as T, numpy as np
from test_wardrobe import *
W=wardrobe
def skin_(f): b,l=f.unseen[-2:];return np.concatenate([b.p,l.p]),np.concatenate([b.t,l.t+len(b.p)])
def ring(p,t,y,keep=None,axis=1):
    o=[0,1,2] if axis==1 else [1,0,2];c=wholebody.slice_at(p[:,o],t,y);return c if keep is None else c[keep(c)]
def polar(c,m,turns):
    a=np.arctan2(*(c-m).T);r=np.linalg.norm(c-m,axis=1);near=np.abs((a[:,None]-turns+np.pi)%(2*np.pi)-np.pi)<.09
    return np.where(near,r[:,None],-1).max(0),np.where(near,r[:,None],9).min(0)
mm=lambda v:(np.asarray(v)*1000).round(2).tolist()
def one(f,n): return [q for q in f.unseen if q.extras.get('czesc')==n]
f=sewn('bluzka');q=one(f,'bluzka')[0];P,TT=skin_(f);k=pieces(q);n=np.bincount(k);print('kawałki',n.tolist())
main=W.piece(q,k==n.argmax())
im=np.asarray(q.image.convert('RGB'));col=lambda p:im[int(p.uv[0,1]*im.shape[0]),int(p.uv[0,0]*im.shape[1])].tolist()
for i in range(len(n)):
    if i!=n.argmax():
        r=W.piece(q,k==i);h=len(r.p)//2;w=np.linalg.norm(r.p[:h]-r.p[h:],axis=1);d=np.abs(sewing.nearest(r.p,main.p,main.t,40)[0]);print(i,len(r.t),col(r),'szer',mm([w.min(),w.max()]),'nad',mm([d.min(),np.median(d),d.max()]),r.p.mean(0).round(3),r.p.min(0).round(3),r.p.max(0).round(3))
for x in (0.001,.03,.06,.075):
    c=ring(main.p,main.t,x,axis=0)  # (y? , z)
    print('dekolt',x,'przód',c[c[:,1]<-.03][:,0].max().round(4),np.interp(x,*W.NECK),'tył',c[c[:,1]>.03][:,0].max().round(4),np.interp(x,*W.NAPE))
d=sewing.nearest(main.p,P,TT)[0];print('od skóry',mm(np.percentile(d,[0,1,5,25,50,75,95,100])))
for y in (.90,1.0,1.1):
    c=ring(main.p,main.t,y,lambda c:np.abs(c[:,0])<.2);T_=np.linspace(-3,3,13);o,i=polar(c,np.zeros(2),T_);print('pas',y,mm(o),mm(o-i))
