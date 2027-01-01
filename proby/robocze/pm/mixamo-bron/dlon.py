import json,glob,numpy as np
R={}
for f in glob.glob('w.*.json'): R.update(json.load(open(f)))
def get(n):
    r=R['/root/mixamo/'+n]; return np.array(r['klatki']),{b:i for i,b in enumerate(r['kosci'])},r['fps']
def base(P,K,k):
    l=P[k,K['LeftUpLeg']]-P[k,K['RightUpLeg']]; l=l*[1,1,0]; l/=np.linalg.norm(l); return l,np.cross(l,[0,0,1.])
for n,step in(('weapons/Rifle Put Away.fbx',4),('weapons/Drawing Gun.fbx',3)):
    P,K,fps=get(n); print(n)
    for k in range(0,len(P),step):
        l,f=base(P,K,k); o=[]
        for h,ref in(('RightHand','RightUpLeg'),('RightHand','RightArm'),('LeftHand','LeftUpLeg')):
            d=P[k,K[h]]-P[k,K[ref]]; o.append('%s-%s bok %+.2f przod %+.2f gora %+.2f'%(h[0],ref[:9],d@l,d@f,d[2]))
        print('  %.2f '%(k/fps)+' | '.join(o))
print('SMIERCI: biodra przeniesione, czas do ziemi, stopy')
for p in sorted(R):
    if 'death' in p and '8-Way' not in p or 'dying' in p:
        P,K,fps=get(p[13:]); d=P[:,0]-P[0,0]; hz=P[:,0,2]; g=int(np.argmax(hz<0.25)); c=P[-1,K['Spine2']]; l=P[-1,K['LeftArm']]-P[-1,K['RightArm']]; u=P[-1,K['Neck']]-P[-1,0]; n=np.cross(l,u)
        print('%-60s niesienie %.2f m, na ziemi po %.2f s, lezy %s'%(p[13:-4],np.hypot(*d[-1,:2]),g/fps,'na plecach' if n[2]>0.02 else 'na brzuchu' if n[2]<-0.02 else 'na boku'), np.round(n/np.linalg.norm(n),2))
