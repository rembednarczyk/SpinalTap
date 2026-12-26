"""wz.py: view of the posed figure with Blender's flaps; as module: picture(body, bones, cloth, t, turn, mid, half, size)"""
import json,sys
G='/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
import numpy as np
from PIL import Image
import garmentcheck as gc, raster
from panels import placed
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
def flapless(b):
    belt=json.load(open(b.path[:-4]+'.json'))['pasek_m']
    return ~((b.layer=='plaszcz')&(b.piece!='kolnierz')&(b.p[b.t][:,:,1].min(1)<belt-.004))
def picture(b,bones,cloth,ct,turn,mid,half,size,head=False):
    p,_=b.posed(bones); keep=np.flatnonzero(b.keep if head else b.keep&(b.layer!=gc.HEAD)); t=b.t[keep]; n=gc.smooth(b,p,keep); of=b.colour(keep); k0=len(t); col=b.wool
    q=np.concatenate([p,cloth]); n=np.concatenate([n,placed(cloth,ct)]); t=np.concatenate([t,ct+len(p)])
    def paint(k,s):
        out=np.tile(col,(len(k),1)); on=k<k0; out[on]=of(k[on],s[on]); return out
    return raster.shaded(q,t,n,paint,turn,mid,half,size)
def body(f):
    b=gc.Ubrany(f); b.path=f; b.keep=flapless(b)
    m=b.material[(b.piece=='plecy_L')][0]; tri=b.t[b.piece=='plecy_L']; b.wool=b.colour(np.flatnonzero(b.piece=='plecy_L'))(np.arange(len(tri)),np.full((len(tri),3),1/3)); b.wool=np.percentile(b.wool,80,axis=0); return b
if __name__=='__main__':
    r=[]
    for s in sys.argv[3:]:
        f,w,c,k=s.split(':'); b=body(O+f+'.vrm'); P=next(iter(json.load(open(O+f+'.poz.json')).values()))[c]; z=np.load(O+w+'/'+c+'.npz'); row=[]
        for i in map(int,k.split(',')):
            fl=b.posed(P[i])[1]; h=np.array(P[i]['J_Bip_C_Hips']).reshape(4,4)[3,:3]*[1,1,fl]
            row+=[picture(b,P[i],z['p'][i].astype(float),z['t'],int(t),h+[0,-.1,0],.65,(330,430)) for t in sys.argv[2].split(',')]
        r.append(np.concatenate(row,1))
    w=max(x.shape[1] for x in r); Image.fromarray(np.concatenate([np.pad(x,((0,0),(0,w-x.shape[1]),(0,0))) for x in r])).save(sys.argv[1])
