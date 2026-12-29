import sys; sys.argv=[sys.argv[0], sys.argv[1]]; v=float(sys.argv[1])
sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/blender/garments/test','/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/blender/garments']
import test_built as t, numpy as np

c=t.Built; c.setUpClass(); o=c('boots'); pic,parts=o.boots()
for n in ('gumka_L','gumka_R'):
    uv,tt=parts[n]; x,y=(np.einsum('sk,tkd->tsd',t.INSIDE,uv[tt]).reshape(-1,2)*t.atlas.SIZE).astype(int).T
    s=pic[y,x]; print(v,n,s[s.sum(1).argmax()].tolist(), int((np.abs(s-[92,95,105]).max(1)==0).sum()), len(np.unique(x*4096+y)))
e=[m for g,m in c.laid[1] if 'gumka_L' in m][0]['gumka_L']; print(len(e.p), 'shade', np.sort(e.shade.ravel())[:8], 'k', t.atlas.cloth(*c.laid)[1])
c.doClassCleanups()
