import sys; sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/seki-testy-ci/tools/blender/characters/test')
from test_wardrobe import *
import types
for off in (False,True):
    if off: wardrobe.fork=lambda p: np.ones((len(p),3))
    fig=sewn('spodnie'); cl=garment(fig,'spodnie')[0]; sk=skin(fig)
    dol=game().parts['dol']; kd=pieces(dol); main=np.bincount(kd).argmax(); was=wardrobe.piece(dol,kd==main); pouch=wardrobe.piece(dol,kd!=main)
    own,at=sewing.welded(was.p); p=was.p[at]
    rows=[]
    for a in p[(np.abs(p[:,0])<.09)&(p[:,1]>.70)&(p[:,1]<.86)]:
        near=(np.abs(cl.p[:,1]-a[1])<.03); q=cl.p[near]; i=np.linalg.norm(q[:,[0,2]]-a[[0,2]],axis=1).argmin()
        rows.append((*a,*(q[i]-a)))
    r=np.array(rows); h=np.linalg.norm(r[:,[3,5]],axis=1)*1000
    print('bez fork' if off else 'z fork', len(r)); o=h.argsort()[::-1][:14]; print(np.c_[r[o,:3].round(3),h[o].round(2),(r[o,4]*1000).round(2)])
    # waist
    c=Trousers; 
    far=[reach(cl.p,cl.t,.955,np.zeros(2),np.linspace(-np.pi,np.pi,24,endpoint=False))[0],reach(*sk,.955,np.zeros(2),np.linspace(-np.pi,np.pi,24,endpoint=False))[0]]
    print('pas mm',((far[0]-far[1])*1000).round(2), np.nanmedian(far[0]-far[1])*1000)
    # pouch to cloth
    ka=pieces(cl); 
    cand=[wardrobe.piece(cl,ka==i) for i in np.unique(ka) if (ka==i).sum()==len(pouch.t)]
    print('kandydaci',len(cand))
    for q in cand:
        if len(q.p)==len(pouch.p):
            print('ten sam porzadek?', (q.p-pouch.p)[:3].round(4).tolist(), 'ruch', np.percentile(np.linalg.norm(q.p-pouch.p,axis=1),[0,50,100])*1000)
            d0=sewing.nearest(pouch.p,was.p,was.t,40)[0]; d1=sewing.nearest(q.p,cl.p[:],cl.t[ka!=ka[0]] if 0 else split_up(cl)[0].t,40)[0] if 0 else sewing.nearest(q.p,split_up(cl)[0].p,split_up(cl)[0].t,40)[0]
            print('do sukna przed',np.percentile(d0,[0,5,50,95,100])*1000,'po',np.percentile(d1,[0,5,50,95,100])*1000)
