import sys; S4='/tmp/claude-0/s/999399459739/scratchpad/f4'; sys.path.insert(0,S4); sys.argv=['m','1','/tmp/claude-0/s/999399459739/scratchpad/e3f3/mori/n10.vrm','x']
from miara import *
for w in '12345':
  for n in ('przed:stala','przed:lancuszki-rzad','f4:n9','f5:n10','wzor'):
    P,b=load('f5:n10' if n=='wzor' else n,w); own=ruch.front(b); r=[]; g=[]
    for k in (10,20,40,60):
        f=P['kucanie'][k]; q,flip=b.posed(f); Y=q[own] if n!='wzor' else np.load(f'{D}/wzor/{w}/kucanie.npz')['p'][k,:208].astype(float)
        m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(f['J_Bip_C_Hips']).reshape(4,4)); E=((np.column_stack([Y*[1,1,flip],np.ones(208)])@m[:,:3]).reshape(16,13,3))*100
        r.append(max((E[6:12,c,1]-E[5,c,1]).max() for c in (0,1,11,12)))
    print(w,n,'ponad pasem cm',np.round(r,1),flush=True)
