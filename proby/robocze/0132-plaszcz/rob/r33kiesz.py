# r33kiesz.py OUT clip:frames NAME.. : front view as the film's camera x4: the corner of the left flap; columns 0-10 cm from its edge: cm of lining and edge strip seen over the trousers
import sys; from r33tusz import *
def one(f,c,i,SC=4):
    b,q,F,on,N,e=ink(f,c,i,0,SC); pc=np.full(F.shape,'',dtype=object); pc[on]=b.piece[F[on]]; low=np.zeros(F.shape,bool); belt=json.load(open(wz.O+f+'.json'))['pasek_m']
    lay=np.full(F.shape,'',dtype=object); lay[on]=b.layer[F[on]]; coat=lay=='plaszcz'; h=np.full(F.shape,9.); h[on]=b.p[b.t[F[on]]][:,:,1].mean(1)-belt
    side=np.zeros(F.shape); side[on]=b.p[b.t[F[on]]][:,:,0].mean(1); left=side<0
    cm=.249/SC; flapfront=coat&left&(h<.0)&(h>-.30); top=coat&left&(h>0)&(h<.05)&(pc=='przod_L')
    xs=np.flatnonzero(top.any(0)); x0=xs.min() if len(xs) else 0; w=int(10/cm); r=[]
    Y=np.flatnonzero(top.any(1)).max(); dark=np.isin(pc,('podszewka','brzeg'))&coat
    for x in range(x0+int(.6/cm),min(x0+w,F.shape[1])):
        ys=np.flatnonzero(dark[:,x]&(np.arange(F.shape[0])>Y-int(8/cm)));
        if len(ys)==0: r.append(0); continue
        y=ys.min(); z=np.flatnonzero(lay[y:,x]=='spodnie'); r.append((z[0] if len(z) else 0)*cm)
    pal={'przod_L':(120,95,70),'plecy_L':(180,120,60),'przod_R':(100,100,100),'podszewka':(240,200,0),'brzeg':(220,0,0),'':(255,255,255)}
    im=np.full(F.shape+(3,),(70,90,170),np.uint8)
    for k,v in pal.items(): im[pc==k]=v
    im[top]=(60,200,60); yy=np.flatnonzero(top.any(1)); y0=yy.max(); im=im[y0-30*SC//2:y0+40*SC//2, x0-10*SC:x0+60*SC]
    return b,r,im
if __name__=='__main__':
    c,I=sys.argv[2].split(':'); rows=[]
    for f in sys.argv[3:]:
        row=[]
        for i in map(int,I.split(',')):
            _,r,im=one(f,c,i); row.append(np.repeat(np.repeat(im,2,0),2,1)); print(f,i,'kieszonka max %.1f sr %.1f cm'%(max(r or [0]),np.mean(r or [0])))
        rows.append(np.concatenate(row,1))
    h=max(r.shape[1] for r in rows); Image.fromarray(np.concatenate(rows)).save(sys.argv[1])
