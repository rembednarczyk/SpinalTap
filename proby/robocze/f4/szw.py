import sys; S='/tmp/claude-0/s/999399459739/scratchpad'; av=sys.argv[1:]; sys.argv=[sys.argv[0],'1','x','y']
sys.path.insert(0,S+'/f4'); import miara; from miara import *
a.plik=S+'/e3f3/mori/n8.vrm'
for name in ['wzor','przed:stala','przed:lancuszki-rzad']+av:
  P,b=load('rec' if name=='wzor' else name,'1'); own=ruch.front(b)
  for c in ('chod','bieg','zwrot','zwrot w biegu','kucanie','siad'):
    if name=='wzor':
        z=np.load(f'{D}/wzor/1/{c}.npz')['p'][:,:208].astype(float); X=[]
        for q,f in zip(z,P[c]):
            m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(f['J_Bip_C_Hips']).reshape(4,4)); flip=b.posed(f)[1]; X.append(np.column_stack([q*[1,1,flip],np.ones(208)])@m[:,:3])
        X=np.array(X)
    else: X=np.array([ruch.in_hips(b,f,own) for f in P[c]])
    w=ruch.shaken(X); k,i=np.unravel_index(w.argmax(),w.shape); top=np.sort(w.max(1))[::-1][:6]
    print(f'{name:22.22} {c:14} p99 {np.percentile(w,99):5.1f} max {w.max():4.0f} kl {k+1} rzad {i//13} kol {i%13} >60 punkty {(w>60).sum()} klatki {(w.max(1)>60).sum()} najw. klatki {np.round(top).astype(int)}')
