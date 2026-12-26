import sys; S='/tmp/claude-0/s/999399459739/scratchpad'; av=sys.argv[1:]; sys.argv=[sys.argv[0],'1','x','y']
sys.path.insert(0,S+'/f4'); import miara; from miara import *
a.plik=S+'/e3f3/mori/n8.vrm'; c=av[0]
for name in av[1:]:
    P,b=load(name,'1'); own=ruch.front(b); X=np.array([ruch.in_hips(b,f,own) for f in P[c]]); w=ruch.shaken(X)
    print(name,'p99 %.1f'%np.percentile(w,99)); W=w.reshape(len(w),16,13)
    print(' kolumny p99',np.round(np.percentile(W,99,axis=(0,1))).astype(int),'rzedy',np.round(np.percentile(W,99,axis=(0,2))).astype(int))
    print(' klatki max',np.round(w.max(1)).astype(int).tolist())
