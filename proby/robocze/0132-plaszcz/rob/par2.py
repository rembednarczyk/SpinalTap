"""par.py OUT NAME WZOR turns clip:frames ... : engine row over the pattern row"""
import json,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
import wz,numpy as np,garmentcheck as gc
from PIL import Image
out,f,W,turns=sys.argv[1:5]; turns=[int(t) for t in turns.split(',')]; who='kuro' if f.startswith('kuro') else 'ume'
a=gc.Ubrany(wz.O+f+'.vrm'); b=wz.body(wz.O+f+'.vrm'); P=next(iter(json.load(open(wz.O+f+'.poz.json')).values())); rows=[]
for s in sys.argv[5:]:
    c,k=s.split(':'); z=np.load(f'{wz.O}{W}-{who}/{c}.npz'); e=[];w=[]
    for i in map(int,k.split(',')):
        fl=a.posed(P[c][i])[1]; h=np.array(P[c][i]['J_Bip_C_Hips']).reshape(4,4)[3,:3]*[1,1,fl]+[0,-.12,0]
        for t in turns:
            e.append(gc.view(a,P[c][i],t,h,.55,(290,380),own=a.layer!=gc.HEAD)); w.append(wz.picture(b,P[c][i],z['p'][i].astype(float),z['t'],t,h,.55,(290,380)))
    rows+=[np.concatenate(e,1),np.concatenate(w,1)]
m=max(r.shape[1] for r in rows); Image.fromarray(np.concatenate([np.pad(r,((0,0),(0,m-r.shape[1]),(0,0))) for r in rows])).save(out)
