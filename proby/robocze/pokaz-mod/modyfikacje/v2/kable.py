import sys; sys.path.insert(0,sys.argv[-1]); from przenik import *
s,arm,mods,rep,ob=kobieta(); o=mods[0]; nm=list(o['czesci']); x=(1,0,0); Z=(0,0,1)
R=lambda k:stoi(extra={J+'C_Spine':[(x,18*k)],J+'C_Chest':[(x,18*k)],J+'C_UpperChest':[(x,14*k)],J+'C_Neck':[(x,10*k)]})
P={'pochyl60':R(1),'odchyl25':R(-.4),'skret66':stoi(extra={J+'C_Spine':[(Z,12)],J+'C_Chest':[(Z,12)],J+'C_UpperChest':[(Z,12)],J+'C_Neck':[(Z,30)]})}
def osie():
    V,T,g=ev(o); V=np.array(V); r={}
    for j in range(3):
        v=V[g==nm.index('kabel_%d'%j)+1]; n=11 if len(v)==176 else 7; q=v.reshape(-1,n,3)[:,:-1].mean(1); r[j]=np.linalg.norm(np.diff(q,axis=0),axis=1)
    return r
pose(arm,{}); a=osie()
for k,p in P.items():
    pose(arm,p); b=osie(); print('KABEL',k,[('dlugosc x%.2f'%(b[j].sum()/a[j].sum()),'max x%.2f odcinek %d z %d'%((b[j]/a[j]).max(),(b[j]/a[j]).argmax()+1,len(a[j]))) for j in range(3)])
