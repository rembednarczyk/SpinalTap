import json,glob,numpy as np,os
R={}
for f in sorted(glob.glob('w.*.json')): R.update(json.load(open(f)))
def nm(f): return f.replace('/root/mixamo/','').replace('weapons/','').replace('.fbx','')
M={}
for f in sorted(R):
    r=R[f]
    if 'blad' in r: print('BLAD',nm(f),r['blad']); continue
    P=np.array(r['klatki']); K={b:i for i,b in enumerate(r['kosci'])}; M[nm(f)]=P
    T=(len(P)-1)/r['fps']; h=P[:,0]
    left=(P[0,K['LeftUpLeg']]-P[0,K['RightUpLeg']]); left[2]=0; left/=np.linalg.norm(left)
    fwd=np.cross(left,[0,0,1.])
    d=h[-1]-h[0]; v=d/max(T,1e-6)
    rel=P-h[:,None,:]; loop=np.abs(rel[-1]-rel[0]).max()
    l1=P[-1,K['LeftUpLeg']]-P[-1,K['RightUpLeg']]; ang=np.degrees(np.arctan2(left[0]*l1[1]-left[1]*l1[0],left[:2]@l1[:2]))
    hh=np.linalg.norm(P[:,K['LeftHand']]-P[:,K['RightHand']],axis=1)
    print('%-58s %5.2fs | przod %+5.2f lewo %+5.2f m/s | obrot %+4.0f | biodra %.2f-%.2f | petla %.3f | dlonie %.2f-%.2f'%(nm(f),T,v@fwd,v@left,ang,h[:,2].min(),h[:,2].max(),loop,hh.min(),hh.max()))
print('\nPOROWNANIE Pro Rifle a 8-Way (najwieksza roznica polozenia kosci wzgledem bioder, m)')
for n in M:
    if n.startswith('Pro Rifle Pack/'):
        o=n.replace('Pro Rifle Pack','Rifle 8-Way Locomotion Pack')
        a,b=M[n],M.get(o)
        if b is None: print(n,'brak'); continue
        if a.shape!=b.shape: print(n,'inna dlugosc',len(a),len(b)); continue
        x=np.abs(a-b).max()
        if x>0.002: print(n,'%.3f'%x)
np.save('m.npy',M,allow_pickle=True)
