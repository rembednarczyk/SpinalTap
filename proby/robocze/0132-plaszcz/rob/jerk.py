import json,sys
G='/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
import numpy as np, garmentcheck as gc, ruch
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
for f in sys.argv[1:]:
    b=gc.Ubrany(O+f+'.vrm'); c=(b.layer=='plaszcz'); v=np.unique(b.t[c]); v=v[b.p[v,1]<1.05*b.p[v,1].max()*.6]
    P=next(iter(json.load(open(O+f+'.poz.json')).values()))
    for clip in ('bieg','zwrot'):
        q=np.array([ruch.in_hips(b,x,v) for x in P[clip]]); s=ruch.shaken(q); m=s.max(1); k=np.argsort(-m)[:6]; print(f,clip,'worst frames',sorted(k.tolist()),np.round(m[k]),'at',np.round(b.p[v[np.argmax(s[k[0]])]],2),'frames>50mm',int((m>50).sum()),'of',len(m))
