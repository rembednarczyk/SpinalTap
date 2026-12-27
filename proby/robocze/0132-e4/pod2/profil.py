"""profil.py plik pozy klip klatki...: podeszwa R i L po dlugosci: wysokosc spodu (cm) od palcow do piety"""
import sys
ARG=sys.argv; sys.argv=ARG[:3]
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open(__file__.replace('profil','stopy')).read())
clip=ARG[3]
for i in map(int,ARG[4:]):
    b=d[clip][i]
    M=np.stack([B@np.array(b[n]).reshape(4,4) if n in b else np.zeros((4,4)) for n,B in zip(names,binds)])
    q=np.einsum('ij,ijk->ik',W,np.einsum('ik,ijkl->ijl',H,M[J]))
    for s,l in ((1,'R'),(-1,'L')):
        o=(P[:,0]*s>0); out=[]
        for z in np.arange(-.19,.1,.03):
            k=o&(P[:,2]>=z)&(P[:,2]<z+.03)
            out.append(f'{q[k,1].min()*100:5.1f}' if k.any() else '  -  ')
        kn=np.array(b[f'J_Bip_{s>0 and "R" or "L"}_Foot'])[12:15]
        print(clip,i,l,'palce>pieta',*out,'kostka',(kn[1]*100).round(1),'biodra',round(b['J_Bip_C_Hips'][13]*100,1))
