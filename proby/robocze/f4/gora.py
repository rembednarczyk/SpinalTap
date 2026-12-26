import sys; S='/tmp/claude-0/s/999399459739/scratchpad'; av=sys.argv[1:]; sys.argv=[sys.argv[0],'1','x','y']
sys.path.insert(0,S+'/f4'); import miara; from miara import *
who,clip,fr,plik=av[:4]; a.plik=plik; f=int(fr); P,b=load('rec',who)
m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(P[clip][f]['J_Bip_C_Hips']).reshape(4,4)); q,flip=b.posed(P[clip][f]); t=b.t[b.layer=='spodnie']
h=(np.column_stack([q*[1,1,flip],np.ones(len(q))])@m[:,:3])*100; T=h[t]; g=np.random.default_rng(0).dirichlet([1,1,1],60); X=np.einsum('kc,ncx->nkx',g,T).reshape(-1,3)
print('najwyzszy punkt spodni (y cm) nad x (kolumny) i z (wiersze)'); xs=np.arange(-20,17,2.5); print('       ',' '.join('%6.1f'%x for x in xs))
for z in np.arange(-8,-46,-3): print('%6.1f '%z,' '.join('%6.1f'%X[k,1].max() if (k:=(abs(X[:,0]-x)<.8)&(abs(X[:,2]-z)<.8)).any() else '   -  ' for x in xs))
