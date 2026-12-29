import sys,time; C='/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/blender/characters'
sys.path[:0]=[C,C+'/test']
t=time.time(); from test_head import *; print('import',time.time()-t); t=time.time()
s=Sculpt(G); print('sculpt',time.time()-t); a=paint.Atlas(MORI); print('atlas',time.time()-t); f=Face(s,a); print('face',time.time()-t)
sk=f.piece() if hasattr(f,'piece') else None; print(time.time()-t,[m for m in dir(f) if m[0]!='_'])
