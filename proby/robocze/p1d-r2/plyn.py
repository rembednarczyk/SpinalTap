from sim import *
def res(a,b,A,B,t=32,R=16):
    r=[];h,w=a.shape
    for y in range(R,h-t-R,t*2):
        for x in range(R,w-t-R,t*2):
            if (A[y:y+t,x:x+t]<252).any(): continue
            q=a[y:y+t,x:x+t]; s=q.std()
            if s<4: continue
            best=1e9
            for dy in range(-6,7,1):
                for dx in range(-R,R+1):
                    e=np.abs(q-b[y+dy:y+dy+t,x+dx:x+dx+t]).mean()
                    if e<best: best=e
            r.append((best,best/s))
    r=np.array(r); return np.median(r[:,0]),np.median(r[:,1]),np.percentile(r[:,1],90),len(r)
for s in ('marsz','obrot'):
    for name,D,j in (('P1b',S+'v-p1d1/out/d-',0),('po',S+'p1d-r2/v3/out/d-',1)):
        q=[load(f'{D}{s}{k}') for k in range(2)]; L=[(x[j][...,:3].astype(float)@L7) for x in q]
        print(s,name,'reszta po dopasowaniu ruchu: %.2f, wobec kontrastu %.3f, 90%% %.3f (%d bloków)'%res(L[0],L[1],q[0][0][...,3],q[1][0][...,3]))
