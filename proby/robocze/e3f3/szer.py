import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
for who in '123':
  z=np.load(D+f'/wzor/{who}/kucanie.npz')['p']
  for name,pk,f in (('A','przed','stala'),('cz2','przed','lancuszki-rzad'),('l0','k3e0','n2') if 0 else ('lap.65','lap0.65','n2'),('lap.85','lap0.85','n2'),('wzor','lap0.85','n2')):
    b=gc.Ubrany(D+f'/mori/{f}.vrm'); own=ruch.front(b); P=poses(pk,who,f,'kucanie'); w=[]
    for k in (20,40,70):
        m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(P[k]['J_Bip_C_Hips']).reshape(4,4))
        if name=='wzor': q=z[k][:208].astype(float); flip=b.posed(P[k])[1]
        else: q,flip=b.posed(P[k]); q=q[own]
        h=(np.column_stack([q*[1,1,flip],np.ones(len(q))])@m[:,:3]).reshape(16,13,3)[-1]
        w.append((round(float(h[1,0]-h[11,0])*100,1),round(float(np.ptp(h[:,0]))*100,1)))
    print(who,name,'szer. rabka cm (lancuszki, caly) kl 20,40,70:',w)
