import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
for who in '123':
  z=np.load(D+f'/wzor/{who}/siad.npz')['p']
  for name,pk,f in (('A','przed','stala'),('cz2','przed','lancuszki-rzad'),('teraz','ost','n2'),('wzor','ost','n2')):
    b=gc.Ubrany(D+f'/mori/{f}.vrm'); own=ruch.front(b); P=poses(pk,who,f,'siad'); w=[]
    for k in (20,40,len(P)-1):
        m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(P[k]['J_Bip_C_Hips']).reshape(4,4))
        if name=='wzor': q=z[k][:208].astype(float); flip=b.posed(P[k])[1]
        else: q,flip=b.posed(P[k]); q=q[own]
        h=(np.column_stack([q*[1,1,flip],np.ones(len(q))])@m[:,:3]).reshape(16,13,3)[-1]
        w.append(tuple(round(float(h[i,0])*100,1) for i in (0,6,12)))
    print(who,name,'rabek w bok od srodka bioder cm (brzeg, srodek, brzeg):',w)
