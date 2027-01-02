import sys; sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/e14a/tools/blender/characters/seki']
import model,numpy as np
for path in sys.argv[1:]:
    f=model.Figure(path)
    for key in ('Body_00_SKIN','Tops','Bottoms'):
        p=f.part(key);k=model.pieces(p)
        print(path[-30:],key)
        for i in range(k.max()+1):
            q=p.p[p.t[k==i]].reshape(-1,3); js=p.j[p.t[k==i]].ravel(); ws=p.w[p.t[k==i]].ravel()
            b=np.bincount(js,ws); top=np.argsort(-b)[:4]
            print(i,(k==i).sum(),np.round(q.min(0),3),np.round(q.max(0),3),[f.names[f.joints[z]].split('_')[-1] if 0 else f.names[f.joints[z]] for z in top if b[z]>0])
    print([ (f.names[i],np.round(f.at[i],3).tolist()) for i in f.joints if 'Hair' not in f.names[i]][:90])
