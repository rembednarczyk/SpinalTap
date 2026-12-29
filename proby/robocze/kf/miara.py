import json,sys,math
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt as edt
S='/tmp/claude-0/s/999399459739/scratchpad/'
P=json.load(open(S+'koi-fin-plan.json'))
C={'w40':((277,.95,-82),(315.5,5,-94),34),'k40':((350,.95,-79.5),(315.5,8.2,-94),34),'k10':((315.4,.95,-81.5),(315,8,-94),76),'s10':((315,1,-83.4),(315,5,-94),40),'a40':((352,.95,-84),(318,2.6,-94),24)}
def cam(e,t,fov,W=1280,H=720):
    e=np.array(e,float);f=np.array(t)-e;f/=np.linalg.norm(f);r=np.cross([0,1,0],f);r/=np.linalg.norm(r);u=np.cross(f,r);k=math.tan(math.radians(fov)/2)
    def p(q):
        d=q-e;z=d@f;return np.stack([W/2*(1+(d@r)/z/k/(W/H)),H/2*(1-(d@u)/z/k)],-1)
    def inv(px,py):
        d=f+((px-W/2)/(W/2)*k*W/H)[...,None]*r+(-(py-H/2)/(H/2)*k)[...,None]*u
        s=(-94-e[2])/d[...,2];return e[0]+d[...,0]*s,e[1]+d[...,1]*s
    return p,inv
def miara(png,wer,k,wys=False):
    p,inv=cam(*C[k]);im=np.asarray(Image.open(png).convert('RGB')).astype(float)/255;L=im@[.2126,.7152,.0722];L6=im@[.299,.587,.114]
    q=np.array(P[wer]['t']).reshape(-1,4,3)
    let=(q[:,:,2].max(1)>.35)&(q[:,:,0].max(1)<1.7)
    def mask(sel):
        m=Image.new('L',(1280*4,720*4));d=ImageDraw.Draw(m)
        for c in q[sel]:
            w=np.stack([315-c[:,0],5.14+c[:,1],-94+c[:,2]],-1);d.polygon([tuple(x*4) for x in p(w)],fill=255)
        return np.asarray(m).reshape(720,4,1280,4).mean((1,3))/255
    a=mask(let);al=mask(np.ones(len(q),bool));D=edt(al<.05)
    yy,xx=np.mgrid[0:720,0:1280]+.5;X,Y=inv(xx,yy);u=325.8-X;y=Y-.6
    n=np.round((u-1.33)/2.6625);win=np.abs(u-1.33-n*2.6625)<.75
    wall=(y>4.5)&(y<6.4)&~(win&(y>4.94))&(u>6.8)&(u<14)
    if k in ('k40',): wall&=~((xx<640)&(yy<425))
    ring=wall&(D>=2.5)&(D<=9)
    let=a>.5
    r={'lit':(L[let]).mean(),'sciana':L[ring].mean(),'n':(int(let.sum()),int(ring.sum()))}
    r['stos']=r['lit']/r['sciana'];r['stos601']=L6[let].mean()/L6[ring].mean();r['med']=np.median(L[let])/np.median(L[ring])
    return r
if __name__=='__main__':
    for a in sys.argv[1:]:
        f,w,k=a.split(':');r=miara(f+'.png',w,k);print(f[-28:],w,{x:(round(float(v),3) if not isinstance(v,tuple) else v) for x,v in r.items()})
