import sys,pickle,time;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe as W
d,runs=pickle.load(open('stan2.pkl','rb'));print(runs)
t=time.time();f=model.Figure('/home/user/SpinalTap/.claude/worktrees/e14b/packages/app/public/models/seki.vrm');print(time.time()-t)
for k,p in f.parts.items(): print(repr(k),p.mesh,p.name,len(p.t))
for k,p in d['parts'].items(): print('stan',repr(k),p.mesh,p.name,len(p.t))
print([ (q.mesh,len(q.t)) for q in f.unseen],[m['name'] for m in f.tree['meshes']] if hasattr(f,'tree') else f.__dict__.keys())
