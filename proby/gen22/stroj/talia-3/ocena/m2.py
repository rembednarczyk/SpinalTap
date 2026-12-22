# rozciagniecie krawedzi i trójkaty w pozach, porownanie; pole/katy trojkatow w talii; symetria; plynnosc konturu
from g import *
gs={k:G(p) for k,p in M.items() if k in('przed','po')}
def R(ax,d):
    a=np.radians(d);c,s=np.cos(a),np.sin(a);return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def B(n): return 'J_Bip_'+n
rece=lambda k:{B('L_UpperArm'):R('z',k),B('R_UpperArm'):R('z',-k)}
P={'stanie':rece(78),'stanie2':rece(-78),'sklon30':{**rece(70),B('C_Spine'):R('x',15),B('C_Chest'):R('x',15)},'sklon-':{**rece(70),B('C_Spine'):R('x',-15),B('C_Chest'):R('x',-15)},'skret40':{**rece(70),B('C_Spine'):R('y',20),B('C_Chest'):R('y',20)},'bok20':{**rece(70),B('C_Spine'):R('z',12),B('C_Chest'):R('z',12)},'rece gora':rece(60),'rece przod':{B('L_UpperArm'):R('y',80)@R('z',0),B('R_UpperArm'):R('y',-80)}}
for nm,ps in P.items():
    o=[]
    for k,g in gs.items():
        t=g.find('Tops')[0];Q=g.skin(t,ps);Q0=t['P'];T=t['T'];E=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0)
        l0=np.linalg.norm(Q0[E[:,0]]-Q0[E[:,1]],axis=1);l1=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);w=l0>.004;z=l1[w]/l0[w];mid=Q0[E[w]].mean(1);ta=(mid[:,1]<1.15)&(np.abs(mid[:,0])<.17);i=np.argmax(z)
        n0=np.cross(Q0[T[:,1]]-Q0[T[:,0]],Q0[T[:,2]]-Q0[T[:,0]]);n1=np.cross(Q[T[:,1]]-Q[T[:,0]],Q[T[:,2]]-Q[T[:,0]]);
        o.append(f'{k}: max {z.max():.2f} @{mid[i].round(2).tolist()} p99 {np.percentile(z,99):.2f} >1.5 {100*(z>1.5).mean():.2f}% tulow max {z[ta].max():.2f} min {z[ta].min():.2f}; ręka L y {Q[:,1].min():.2f}')
    print(nm,'|',' || '.join(o))
# czy pozy sa we wlasciwa strone
g=gs['po']
for nm in('stanie','stanie2'):
    w=g.world(P[nm]);print(nm,'dłoń L',w[g.names.index(B('L_Hand'))][:3,3].round(2))
