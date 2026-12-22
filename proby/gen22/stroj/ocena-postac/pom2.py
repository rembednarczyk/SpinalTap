from pokaz import *
P={n:laduj(n) for n in('dzis','A','B','C')}
for n,ps in P.items():
    s=np.concatenate([p.P for p in ps if 'Shoes' in p.name]);t=[p.P for p in ps if 'Tops' in p.name][0];b=[p.P for p in ps if 'Bottoms' in p.name][0]
    h=s[s[:,2]>.03];f=s[s[:,2]<-.05]
    print(n,'pięta min y',h[:,1].min().round(3),'palce min y',f[:,1].min().round(3))
    c=np.concatenate([t,b]);
    for y in(1.27,1.24,1.20,1.10,1.05,1.0,.95,.90,.85,.80):
        k=c[(abs(c[:,1]-y)<.008)];kk=k[abs(k[:,0])<.21];print('   y',y,'szer (z rękawem gdy >.21)',np.ptp(k[:,0]).round(3) if len(k) else None, 'gł', np.ptp(k[abs(k[:,0])<.1][:,2]).round(3) if len(k[abs(k[:,0])<.1]) else None)
    for y in(.5,.2,.1):
        k=b[(abs(b[:,1]-y)<.015)&(b[:,0]>0)]
        if len(k):print('   nogawka y',y,'szer',np.ptp(k[:,0]).round(3),'gł',np.ptp(k[:,2]).round(3))
