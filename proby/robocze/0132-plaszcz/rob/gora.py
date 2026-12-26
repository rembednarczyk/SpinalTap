"""gora.py: the pattern's row of the film: klatki-w/<shot>-<who>/%04d.jpg, by the film's camera (orthographic at the figure's depth)"""
import json,os,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
import wz, numpy as np
import garmentcheck as gc, raster
from panels import placed
from PIL import Image
from multiprocessing import Pool
O=wz.O; CLIPS=['stanie','chód','bieg','zwrot','siad','kucanie']; STEP=2
def one(a):
    f,who,clip=a; b=wz.body(f'{O}{f}.vrm'); P=next(iter(json.load(open(f'{O}{f}.poz.json')).values()))[clip]; z=np.load(f'{O}wzor8-{who}/{clip}.npz')
    of_head=(b.w*np.isin(b.j,[i for i,n in enumerate(b.names) if 'Head' in n or 'Eye' in n])).sum(1)>.5
    neck=(b.layer==gc.HEAD)&~of_head[b.t].any(1); low=clip in('siad','kucanie'); ahead=.15 if clip=='kucanie' else 0
    k=np.flatnonzero((b.keep&(b.layer!=gc.HEAD)&~of_head[b.t].all(1))|neck); paint=b.colour(k); k0=len(k)
    for side in (0,1):
        d=f'{O}klatki-w/{CLIPS.index(clip)*2+side:02d}-{0 if who=="kuro" else 1}'; os.makedirs(d,exist_ok=True)
        for i in range(0,len(P),STEP):
            p,_=b.posed(P[i]); c=z['p'][i].astype(float); q,s=gc.dummy(b,p); n=gc.smooth(b,p,k)
            t=np.concatenate([b.t[k],z['t']+len(p),s+len(p)+len(c)]); k1=k0+len(z['t'])
            nn=np.concatenate([n,placed(c,z['t']),placed(q,s)]); pp=np.concatenate([p,c,q])
            def colour(j,sh):
                out=np.full((len(j),3),(196.,170,152)); out[j<k1]=b.wool; on=j<k0; out[on]=paint(j[on],sh[on]); return out
            mid=[0,.68 if low else .72,-ahead if side else 0]
            im=Image.fromarray(raster.shaded(pp,t,nn,colour,TURN[side],mid,3.42*np.tan(.23),(424,640),fine=1 if len(sys.argv)<3 else 2,tilt=TILT[low]))
            for m in range(STEP):
                if i+m<len(P): im.save(f'{d}/{i+m:04d}.jpg',quality=90)
    return clip,who
TURN=(0,90); TILT={False:4.7,True:7.9}
if __name__=='__main__':
    with Pool(2) as p:
        for r in p.imap(one,[(f'{w}11',w,c) for c in CLIPS for w in ('kuro','ume') if os.path.exists(f'{O}wzor8-{w}/{c}.npz') and (sys.argv[1]=='all' or c in sys.argv[1].split(','))]): print(r,flush=True)
