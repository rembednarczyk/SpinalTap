import sys; sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/test')
import test_wardrobe as T, numpy as np
w=T.wardrobe; real=w.over
if len(sys.argv)>1: T.FILE=sys.argv[1]
for rounds in (4,8,12,16,24):
    for free in (0,1):
        moved=[]
        def seen(part,*rest):
            was=part.p.copy(); real(part,*(rest[:-1] if free else rest)); k=w.fork(was)[:,0]<.02; moved.append(part.p[k]-was[k])
        w.over=seen; T.sewn('spodnie',rounds=rounds); w.over=real
        m=moved[0]; print(rounds,'wolno' if free else 'fork',len(m),'bok',(np.hypot(m[:,0],m[:,2]).max()*1000).round(1),'w dół',(np.abs(m[:,1]).max()*1000).round(1),'najwyżej',(m[:,1].max()*1000).round(1),flush=True)
