import sys,pickle;SEKI='/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/seki';sys.path.insert(0,SEKI)
import model,numpy as np
d,at,b=pickle.load(open('stan.pkl','rb'))
for name,p in d['parts'].items():
    k=model.pieces(p);print(name,p.mesh,len(p.t),'img',p.image.size)
    if 'HAIR' in name or 'Face' in name: continue
    for i in np.unique(k):
        t=p.t[k==i];q=p.p[t].reshape(-1,3);_,o=np.unique(np.round(p.p/2e-5).astype(int),axis=0,return_inverse=True);o=o.ravel()[t]
        e=np.sort(np.concatenate([o[:,[0,1]],o[:,[1,2]],o[:,[2,0]]]),1);_,n=np.unique(e,axis=0,return_counts=True)
        print('  ',i,len(t),'otwartych',(n==1).sum(),q.min(0).round(3),q.max(0).round(3))
