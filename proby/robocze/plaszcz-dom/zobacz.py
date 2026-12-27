import sys; sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/garments','/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/characters']
import numpy as np, garmentcheck as gc, json
O='/tmp/claude-0/s/999399459739/scratchpad/plaszcz-dom/'
for f in ('kuro','ume'):
    b=gc.Ubrany(O+f+'.vrm'); print(f,b.p.shape,b.t.shape,set(b.layer),sorted(set(b.piece[b.layer==40])))
    print({k:v for k,v in vars(b).items() if not hasattr(v,'__len__')}.keys(), list(vars(b)))
    c=b.t[b.layer==40]; print(len(c),'tris; total',len(b.t))
    sh=b.glb.json['extras']['sheets']; L,R=[np.array(s['rest']) for s in sh]
    belt=L[0,1,1]; print('belt',belt,'hem',L[0,-1,1])
    # seam over the belt: points of both back pieces on the middle, z>0
    for side in ('plecy_L','plecy_R'):
        q=np.unique(b.t[(b.layer==40)&(b.piece==side)]); p=b.p[q]; back=p[p[:,2]>0.02]
        for y0,y1 in ((belt,belt+.1),(belt-.05,belt-.0),(belt-.12,belt-.05),(belt-.25,belt-.12),(belt-.5,belt-.25)):
            m=back[(back[:,1]>y0-1e-6)&(back[:,1]<=y1+1e-6)]
            if len(m): print(side,round(y0-belt,2),round(y1-belt,2),'x od',m[:,0].min().round(4),'do',m[:,0].max().round(4))
