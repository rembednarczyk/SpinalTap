import sys
sys.path.insert(0,'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ostatni-kurs/ocena-wykonanie')
from m1 import M,np
from collections import Counter
from scipy.spatial import cKDTree
R='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/'
def loops(P,T):
    # sklejone po polozeniu
    u,inv=np.unique(np.round(P,5),axis=0,return_inverse=True);t=inv.reshape(-1)[T];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    E=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1);e,c=np.unique(E,axis=0,return_counts=True);b=e[c==1];nm=(c>2).sum()
    par={}
    def f(x):
        while par.setdefault(x,x)!=x:x=par[x]
        return x
    for a,d in b: par[f(a)]=f(d)
    g={}
    for a,d in b: g.setdefault(f(a),[]).extend([a,d])
    return len(b),nm,[(len(set(v)),u[list(set(v))].min(0).round(3).tolist(),u[list(set(v))].max(0).round(3).tolist()) for v in g.values()]
def obw(P,T,y,strona=0):
    from scipy.spatial import ConvexHull
    A=P[T];q=[]
    for i,j in((0,1),(1,2),(2,0)):
        a,b=A[:,i],A[:,j];k=(a[:,1]-y)*(b[:,1]-y)<0;t=(y-a[k,1])/(b[k,1]-a[k,1]);q.append(a[k]+(b[k]-a[k])*t[:,None])
    q=np.concatenate(q);
    if strona: q=q[q[:,0]*strona>0]
    if len(q)<4: return 0,0,0
    h=ConvexHull(q[:,[0,2]]);return h.area*100,np.ptp(q[:,0])*100,np.ptp(q[:,2])*100
if __name__=='__main__':
  for p in('ostatni-kurs/seki-ostatni-kurs_po.vrm','spodnie-2/seki.vrm','spodnie-2/seki-docelowe.vrm'):
    m=M(R+p);J=m.J;tot=0;print('=====',p,m.size,'mat',len(J['materials']),'prim',sum(len(x['primitives']) for x in J['meshes']))
    for n,nm,q in m.prims():
        T=m.a(q['indices']).reshape(-1,3);u=np.unique(T);P0=m.a(q['attributes']['POSITION']).astype(float);P=P0[u];W=m.a(q['attributes']['WEIGHTS_0'])[u].astype(float);Q=m.a(q['attributes']['JOINTS_0'])[u];N=m.a(q['attributes']['NORMAL'])[u];nl=np.linalg.norm(N,axis=1);A=P0[T];cr=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]);ar=np.linalg.norm(cr,axis=1)/2;tot+=len(T)
        Nm=m.a(q['attributes']['NORMAL'])[T].mean(1);flip=((cr*Nm).sum(1)<0).mean()
        im=m.img(next(x for x in J['materials'] if x['name']==nm))
        print(f"{nm[-26:]:26} tri {len(T):6} y {P[:,1].min():.4f}..{P[:,1].max():.4f} W {W.sum(1).min():.4f}..{W.sum(1).max():.4f} maxwpl {(W>0).sum(1).max()} NaN {np.isnan(P).any()} N {nl.min():.3f}..{nl.max():.3f} zdeg {(ar<1e-10).sum()} odwrotne {flip*100:.2f}% tex {im.size}")
        if any(k in nm for k in('Bottoms','Accessory','Tops','Shoes')):
            b,nmn,l=loops(P0,T);print('    brzegi otwarte',b,'niemanifold',nmn,'pętle',len(l));[print('      ',x) for x in sorted(l,key=lambda x:-x[0])[:12]]
        if 'Bottoms' in nm:
            for y in(.94,.925,.88,.86,.84,.82): print('    y',y,[round(float(z),1) for z in obw(P0,T,y)])
            for y in(.74,.64,.52,.40,.30): print('    noga y',y,[round(float(z),1) for z in obw(P0,T,y,1)],[round(float(z),1) for z in obw(P0,T,y,-1)])
            E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);a,c=P0[E[:,0]],P0[E[:,1]];k=(a[:,0]*c[:,0]<=0)&(np.abs(a[:,0]-c[:,0])>1e-9);t=a[k,0]/(a[k,0]-c[k,0]);z=a[k]+(c[k]-a[k])*t[:,None]
            i=z[:,1].argmin();print('    krok',z[i].round(4))
            for y in np.arange(.80,.98,.02):
                s=z[(np.abs(z[:,1]-y)<.012)]; bk=P[(np.abs(P[:,1]-y)<.008)]; print('     profil y %.2f os-tyl z %.4f najdalej tyl %.4f  os-przod %.4f'%(y,s[:,2].min() if len(s) else 9,bk[:,2].min() if len(bk) else 9,s[:,2].max() if len(s) else 9))
        if 'Shoes' in nm: print('    spód L/R',P[P[:,0]<0][:,1].min(),P[P[:,0]>0][:,1].min(),'max y')
    print('razem',tot)
