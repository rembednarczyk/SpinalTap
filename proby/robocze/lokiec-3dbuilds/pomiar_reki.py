import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/mods')
import numpy as np
from zapis import Osoba
from gniazda import promien, bez_dziur
o=Osoba('/home/user/SpinalTap/packages/app/public/models/ganger.vrm')
for s in 'LR':
    U,L,H=[o.poz['J_Bip_%s_%s'%(s,k)] for k in ('UpperArm','LowerArm','Hand')]
    print(s,'U',U,'L',L,'H',H)
print([(q['mat'],len(q['T'])) for q in o.prym])
L=o.poz['J_Bip_L_LowerArm'];H=o.poz['J_Bip_L_Hand'];U=o.poz['J_Bip_L_UpperArm']
for zb in (('Body_00_SKIN',),('Tops',)):
    q=[x['P'][x['T']] for x in o.prym if any(z in x['mat'] for z in zb)]
    if not q: continue
    t=np.concatenate(q).astype(float); t=t[(t[:,:,0]<U[0]).all(1)]
    for d in (-60,-45,-30,-10,0,10,30,55,70,100,150):
        a=(H-L)/np.linalg.norm(H-L) if d>0 else (L-U)/np.linalg.norm(L-U)
        c=L+a*d*1e-3
        k=np.radians(np.arange(0,360,30.))
        D=np.stack([0*k,np.cos(k),np.sin(k)],1)  # 0 gora, 90 +z tyl, 180 dol, 270 przod
        r=promien(c,D,t,True)
        print(zb[0],d,np.round(r*1e3,0))
