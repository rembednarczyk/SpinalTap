import sys,time;sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/test')
import test_wardrobe as T
for n in ('bluzka','spodnie','buty','kurtka'):
    t=time.time();f=T.sewn(n);q=[q for q in f.unseen if q.extras.get('czesc')==n];print(n,round(time.time()-t,1),[len(x.t) for x in q],[x.p.min(0).round(4).tolist()+x.p.max(0).round(4).tolist() for x in q])
