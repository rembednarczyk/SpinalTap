"""Włosy węższe o 5 mm na stronę na wysokości uszu. Grzywka, spinka i pasma przy twarzy (z < -5,5 cm), czubek, końce i środek karku zostają w miejscu.
Pasma leżące tuż przy skórze (założone za ucho) się nie ruszają: przesunięcie rośnie z odległością od głowy i uszu."""
from krawiec import *
D_W=.0050
Y0,Z0,HK=1.30,-.14,.002
def czaszka(v):
    """Najdalszy |x| skóry (głowa i uszy) na siatce (strona, y, z), poszerzony o ok. 6 mm i wygładzony."""
    M=np.full((2,160,140),.0,np.float32);r=np.random.default_rng(4)
    for m in v.J['meshes'][:2]:
        for q in m['primitives']:
            if 'SKIN' not in v.J['materials'][q['material']]['name']: continue
            P=v.A[q['attributes']['POSITION']].astype(float);T=v.A[q['indices']].reshape(-1,3);T=T[(P[T][:,:,1]>1.31).all(1)];t,b=sample(P,T,300000);S=(P[T[t]]*b[...,None]).sum(1);i=np.round((S[:,1]-Y0)/HK).astype(int).clip(0,159);k=np.round((S[:,2]-Z0)/HK).astype(int).clip(0,139);np.maximum.at(M,((S[:,0]>0).astype(int),i,k),np.abs(S[:,0]))
    return np.stack([nd.gaussian_filter(nd.grey_dilation(a,(9,13)),(2.5,4.)) for a in M])
def pole_x(P,M):
    x,y,z=P.T;a=np.abs(x);w=nd.map_coordinates
    s=np.where(x>0,w(M[1],[(y-Y0)/HK,(z-Z0)/HK],order=1,mode='nearest'),w(M[0],[(y-Y0)/HK,(z-Z0)/HK],order=1,mode='nearest'))
    return -np.sign(x)*D_W*np.clip((a-.050)/.052,0,1)*ss(1.345,1.418,y)*(1-ss(1.478,1.592,y))*ss(-.055,-.028,z)*np.clip((a-s-.0025)/.0100,0,1)
def zwez(src,dst):
    v=V(src);J=v.J;q=J['meshes'][2]['primitives'][0];a=q['attributes'];assert 'HAIR' in J['materials'][q['material']]['name'];P=v.A[a['POSITION']].astype(float);N=v.A[a['NORMAL']].astype(float);C=czaszka(v)
    dx=pole_x(P,C);h=1e-3;g=np.stack([(pole_x(P+h*np.eye(3)[i],C)-pole_x(P-h*np.eye(3)[i],C))/(2*h) for i in range(3)],1) # x'=x+f(x,y,z)
    M=N.copy();k=N[:,0]/(1+g[:,0]).clip(.3);M[:,0]=k;M[:,1]=N[:,1]-g[:,1]*k;M[:,2]=N[:,2]-g[:,2]*k;l=np.linalg.norm(M,axis=1,keepdims=True);M=np.where(l>1e-6,M/np.maximum(l,1e-9),N);P2=P.copy();P2[:,0]+=dx
    same=dx==0;M[same]=N[same]
    a['POSITION']=v.add(np.ascontiguousarray(P2,np.float32),'VEC3');a['NORMAL']=v.add(np.ascontiguousarray(M,np.float32),'VEC3');v.prune();v.save(dst);print(dst,'włosy: przesunięcie max mm',round(np.abs(dx).max()*1000,2),'bez ruchu',round(same.mean()*100),'%')
if __name__=='__main__': zwez(*sys.argv[1:3])
