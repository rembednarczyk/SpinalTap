import sys,time; sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/test')
import test_wardrobe as T, numpy as np
w=T.wardrobe; real=w.over
for rounds in (8,9,10,11,12):
    for free in (0,1):
        moved=[]; t=time.process_time()
        def seen(part,*rest):
            was=part.p.copy(); real(part,*(rest[:-1] if free else rest)); k=w.fork(was)[:,0]<.02; moved.append(part.p[k]-was[k])
        w.over=seen; T.sewn('spodnie',rounds=rounds); w.over=real
        m=moved[0]; print(rounds,free,'bok',(np.hypot(m[:,0],m[:,2]).max()*1000).round(1),'w dół',(np.abs(m[:,1]).max()*1000).round(1),'cpu',round(time.process_time()-t,1),flush=True)
