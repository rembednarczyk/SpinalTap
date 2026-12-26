import sys; S='/tmp/claude-0/s/999399459739/scratchpad'; av=sys.argv[1:]; sys.argv=[sys.argv[0],'1','x','y']
sys.path.insert(0,S+'/f4'); import miara; from miara import *
who,clip,fr,plik=av[:4]; a.plik=plik; f=int(fr)
sp=gc.Ubrany(plik).glb.json['extras']['sheets'][0]
print('rest y',np.array(sp['rest'])[0][:,1],'x',np.array(sp['rest'])[:,1,0], 'z',np.array(sp['rest'])[1][:,2])
print('hold1',[(h['bone'][6:],round(h['share'],2)) for h in sp['hold'][0][1]],[(h['bone'][6:],round(h['share'],2)) for h in sp['hold'][2][1]],[(h['bone'][6:],round(h['share'],2)) for h in sp['hold'][0][2]])
for l in sp['legs']: print(l['bone'],l['radius'],l['bent'],np.round(l['from'],3),np.round(l['to'],3))
print('room',sp['room'],'grip',sp['grip'],'fold',sp['fold'])
for name in ['wzor']+av[4:]:
    P,b=load('rec' if name=='wzor' else name,who); own=ruch.front(b)
    m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(P[clip][f]['J_Bip_C_Hips']).reshape(4,4)); q,flip=b.posed(P[clip][f])
    if name=='wzor': X=np.load(f'{D}/wzor/{who}/{clip}.npz')['p'][f][:208].astype(float)
    else: X=q[own]
    h=(np.column_stack([X*[1,1,flip],np.ones(208)])@m[:,:3]).reshape(16,13,3)*100
    leg=np.unique(b.t[b.layer=='spodnie']); d=cKDTree(q[leg]).query(X.reshape(16,13,3))[0]*100
    print(name); 
    for r in range(3,16): print(r,' '.join('(%5.1f %5.1f %5.1f|%4.1f)'%(*h[r,c],d[r,c]) for c in (0,1,3,6,9,11,12)))
    if name=='wzor':
        T=[]
        for s in 'LR':
            for n in ('UpperLeg','LowerLeg'):
                M=np.array(P[clip][f][f'J_Bip_{s}_{n}']).reshape(4,4); p=(M[3,:4]@m[:,:3])*100; T.append((s+n,np.round(p,1)))
        print(T)
