import sys; sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/test')
from test_body_lines import *
for frame, points in bodylines.PATCHES:
    with only(PATCHES=((frame, points),)):
        u, v = grid(points); print((frame, *box(u, v, bodylines.painted(*spots(frame, u, v), STEP) > .5)))
fr=list(dict.fromkeys(l[0] for l in bodylines.LINES))
for frame in fr:
    own=tuple(l for l in bodylines.LINES if l[0]==frame)
    with only(LINES=own):
        u, v = grid([q for l in own for q in l[1]]); print(f"{frame!r}: {(len(own), *box(u, v, bodylines.colours(*spots(frame, u, v), STEP)[:,0]<.95))},")
t=Leg('test_degrees_round_it'); Leg.setUpClass()
off=np.radians(4)*np.where(np.round(t.y/.005).astype(int)%2,1,-1); c,s=np.cos(off),np.sin(off)
rough=np.stack([c*t.n[:,0]+s*t.n[:,2],0*off,-s*t.n[:,0]+c*t.n[:,2]],1)
g=bodylines.round_the_leg(t.p,rough)-bodylines.round_the_leg(t.p,t.n); w=(t.y>.2)&(t.y<.75)
for l in ((.5,.42,-.64),(-.5,.42,-.64),(.5,.42,.64),(-.5,.42,.64)):
    l=np.array(l)/np.linalg.norm(l); sm=t.n@l; e=w&(np.abs(sm-.1)<.06)&(t.turn*l[0]<0); print(e.sum(),np.std((rough@l-sm)[e]),np.std((rough@l+g/80-sm)[e]),np.std((rough@l-g/80-sm)[e]))
