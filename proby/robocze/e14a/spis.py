import sys; sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/e14a/tools/blender/characters/seki']
import model,numpy as np
from collections import Counter
def info(path):
    print('==',path)
    f=model.Figure(path)
    for name,p in f.parts.items():
        _,own=np.unique(np.round(p.p/2e-5).astype(int),axis=0,return_inverse=True);own=own.ravel()
        k=model.pieces(p);e=Counter(tuple(sorted((a,b))) for t in own[p.t] for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])))
        rim=[x for x,c in e.items() if c==1]
        print(f'{name[:44]:44} {p.mesh:14} t{len(p.t):6} v{len(p.p):6} pieces {np.bincount(k).tolist()[:12]} rim {len(rim)} y {p.p[:,1].min():.3f}..{p.p[:,1].max():.3f} x {p.p[:,0].min():.3f}..{p.p[:,0].max():.3f} img {p.image.size}')
    return f
if __name__=='__main__':
    for a in sys.argv[1:]: info(a)
