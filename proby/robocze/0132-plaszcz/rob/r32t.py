# r32t.py OUT clip:frame NAME.. : the back seam at the belt, true colour and by flap (L red, R green), half .16 m
import json,sys; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc,raster
from PIL import Image
c,i=sys.argv[2].split(':'); rows=[]
for f in sys.argv[3:]:
    b=gc.Ubrany(wz.O+f+'.vrm'); q=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))[c][int(i)]; x,fl=b.posed(q); hip=np.array(q['J_Bip_C_Hips']).reshape(4,4); h=hip[3,:3]*[1,1,fl]+[0,.02,0]
    w=hip[2,:3]*[1,1,fl]; t=int(np.degrees(np.arctan2(w[0],w[2]))) if c!='stanie' else 180
    r=[]
    for half,dy in ((.16,.05),(.45,-.2)):
        v=gc.view(b,q,180 if c=='stanie' else t,h+[0,dy,0],half,(480,480),own=(b.layer!=gc.HEAD)&(b.layer!=gc.SKIN)); r.append(v)
        F,_=raster.shot(x,b.t,180 if c=='stanie' else t,h+[0,dy,0],half,(480,480),0); on=F>=0; im=np.full((480,480,3),255,np.uint8); im[on]=[200,200,200]
        for p,col in (('plecy_L',(220,60,60)),('plecy_R',(60,180,60)),('brzeg',(0,0,0)),('podszewka',(240,200,0)),('spodnie',(60,60,200))):
            m=np.zeros(on.shape,bool); m[on]=(b.piece[F[on]]==p); im[m]=col
        r.append(im)
    rows.append(np.concatenate(r,1))
Image.fromarray(np.concatenate(rows)).save(sys.argv[1])
