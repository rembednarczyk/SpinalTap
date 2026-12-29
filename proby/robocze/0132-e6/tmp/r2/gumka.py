import sys; sys.argv=['x']; sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/blender/garments/test','/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/blender/garments']
import test_built as t, numpy as np, gcard
c=next(v for v in vars(t).values() if isinstance(v,type) and hasattr(v,'boots'))
o=c('boots'); o.path='/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2/mori.vrm'
pic,parts=o.boots(); col=gcard.read('garments')['buty']['kolory']; el=gcard.read('elements')
for n,(uv,tt) in parts.items():
    x,y=(np.einsum('sk,tkd->tsd',t.INSIDE,uv[tt]).reshape(-1,2)*t.atlas.SIZE).astype(int).T
    s=pic[y,x]; print(n,s[s.sum(1).argmax()].tolist(),[int(col[el[n[:-2]]['rola']][k:k+2],16) for k in (1,3,5)])
