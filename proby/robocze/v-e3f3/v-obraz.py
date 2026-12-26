"""obraz.py OUT.png KLIP klatki(,) KTO katy(,) nazwa=pozykat:plik.vrm ... [wzor]"""
import json, os, sys
G='/home/user/SpinalTap/.claude/worktrees/gen-fartuch/tools/blender/garments'
sys.dont_write_bytecode=True;sys.path[:0]=[G,G+'/../characters']
import numpy as np
from PIL import Image, ImageDraw
import garmentcheck as gc, raster, ruch
D='/tmp/claude-0/s/999399459739/scratchpad/e3f3'
out,clip,frames,who,turns=sys.argv[1:6]
frames=[int(f) for f in frames.split(',')]; turns=[int(t) for t in turns.split(',')]
S=(300,330); rows=[]
for spec in sys.argv[6:]:
    row=[]
    if spec=='wzor':
        z=np.load(f'{D}/wzor/{who}/{clip}.npz'); base=last
    else:
        name,rest=spec.split('=',1); pk,path=rest.split(':')
        poses=next(iter(json.load(open(f'{D}/pozy/{pk}/{who}/{os.path.basename(path)[:-4]}.json')).values()))[clip]
        base=gc.Ubrany(path); last=base; lastposes=poses
    for f in frames:
        bones=lastposes[f]
        p,flip=base.posed(bones)
        keep=np.isin(base.layer,('spodnie','koszula',gc.SHOES)) if spec=='wzor' else np.isin(base.layer,('spodnie','koszula','fartuch',gc.SHOES))
        t=base.t[keep]
        col=np.where(base.layer[keep]=='fartuch',0,np.where(base.layer[keep]=='spodnie',1,2))
        C=np.array([[176,150,110],[70,86,120],[110,140,140]],float)
        q,tt,cc=p,t,col
        if spec=='wzor':
            c=z['p'][f].astype(float)
            q=np.concatenate([p,c]); tt=np.concatenate([t,z['t']+len(p)]); cc=np.concatenate([col,np.zeros(len(z['t']),int)])
        nn=np.zeros_like(q); fn=np.cross(q[tt[:,1]]-q[tt[:,0]],q[tt[:,2]]-q[tt[:,0]])
        for k in range(3): np.add.at(nn,tt[:,k],fn)
        nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
        hip=np.linalg.inv(base.binds[base.names.index('J_Bip_C_Hips')])[3,:3]
        h=np.array(bones['J_Bip_C_Hips']).reshape(4,4)[3,:3]
        for tn in turns:
            im=raster.shaded(q,tt,nn,lambda k,s:C[cc[k]],tn,[h[0],h[1]-.2,h[2]*flip],.52,S)
            im=Image.fromarray(im); ImageDraw.Draw(im).text((4,4),f'{spec.split("=")[0]} {clip} {f} k{tn}',fill=(0,0,0)); row.append(np.asarray(im))
    rows.append(np.concatenate(row,1))
Image.fromarray(np.concatenate(rows,0)).save(out)
