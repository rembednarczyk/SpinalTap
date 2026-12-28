import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/mods')
import numpy as np
from zapis import Osoba
from gniazda import promien, bez_dziur
o=Osoba('/home/user/SpinalTap/packages/app/public/models/ganger.vrm')
L,H,U=[o.poz['J_Bip_L_'+k] for k in ('LowerArm','Hand','UpperArm')]
t=np.concatenate([x['P'][x['T']] for x in o.prym if 'SKIN' in x['mat']]).astype(float); t=t[(t[:,:,0]<U[0]).all(1)]
def d(v): v=v*[1,0,1]; return v/np.linalg.norm(v)
au,af=d(L-U),d(H-L)
print('zgiecie spoczynkowe', np.degrees(np.arctan2(np.cross(au,af)[1],au@af)))
X=np.array([0,1.,0])
for n,a,sl in (('ramie',-au,(45,50,55,60,65)),('przedramie',af,(55,60,65,70,75))):
    back=np.cross(X,a); back*=np.sign(back[2])
    for s in sl:
        k=np.radians(np.arange(0,360,5.)); D=np.cos(k)[:,None]*X+np.sin(k)[:,None]*back
        r=bez_dziur(promien(L+a*s*1e-3,D,t,True))*1e3
        P=np.c_[np.cos(k)*r,np.sin(k)*r]
        w=np.radians(np.arange(0,360,45))
        print(n,s,'plaskie x+,(+,+),y+(tyl),..,x-,..,y-(przod),..',np.round((P@np.c_[np.cos(w),np.sin(w)].T).max(0),1))
