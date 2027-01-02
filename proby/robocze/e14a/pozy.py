"""Ciało i warstwa w pozach gry: ile ciała wychodzi przez strój, i jak rozciągają się brzegi warstwy."""
import sys;sys.path.insert(0,'.')
from rend import *
import json
from scipy.spatial import cKDTree
d=json.load(open('pozy.json'));g,a=load(sys.argv[1] if len(sys.argv)>1 else 'po.vrm')
def part(k,mesh='Body.baked'): return [q for q in a if q['mesh']==mesh and k in q['name']]
tops,bot=part('Tops'),part('Bottoms')
body=[q for q in a if q['mesh']=='Cialo.baked'];shoes=part('B_Eye_Mech')
s=d['sample'];
def skin(q,B):
    M=B[q['j']];p=np.c_[q['p'],np.ones(len(q['p']))]
    return np.einsum('ni,nkij,nk->nj',p,M,q['w'])[:,:3]
def cat(qs,B):
    P=[];T=[];o=0
    for q in qs:P.append(skin(q,B));T.append(q['t']+o);o+=len(q['p'])
    return np.concatenate(P),np.concatenate(T)
def outside(x,P,T,reach=.06):
    """odległość ze znakiem do najbliższego miejsca stroju: + na zewnątrz"""
    A,Bb,C=P[T[:,0]],P[T[:,1]],P[T[:,2]];N=np.cross(Bb-A,C-A);N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
    _,k=cKDTree((A+Bb+C)/3).query(x,k=24)
    best=np.full(len(x),9.);sg=np.zeros(len(x))
    for c in k.T:
        a_,b_,c_=A[c],Bb[c],C[c];ab,ac,ap=b_-a_,c_-a_,x-a_
        d1,d2,d3,d4,d5=(ab*ab).sum(1),(ab*ac).sum(1),(ac*ac).sum(1),(ap*ab).sum(1),(ap*ac).sum(1)
        den=d1*d3-d2*d2+1e-18;v=(d3*d4-d2*d5)/den;w=(d1*d5-d2*d4)/den
        q=a_+ab*v[:,None]+ac*w[:,None];out=(v<0)|(w<0)|(v+w>1)
        for u,e,l in((a_,ab,d1),(a_,ac,d3),(b_,c_-b_,((c_-b_)**2).sum(1))):
            t=(((x-u)*e).sum(1)/(l+1e-18)).clip(0,1);qq=u+e*t[:,None]
            m=out&(np.linalg.norm(x-qq,axis=1)<np.linalg.norm(x-q,axis=1)) if u is not a_ or e is not ab else out
            q=np.where(m[:,None],qq,q)
        r=np.linalg.norm(x-q,axis=1);z=r<best;best=np.where(z,r,best);sg=np.where(z,((x-q)*N[c]).sum(1),sg)
    return best*np.sign(sg)
rest=np.concatenate([q['p'] for q in body]);y,ax=rest[:,1],abs(rest[:,0])
# które miejsca ciała zakrywa dziś strój: w spoczynku pod materiałem
I=np.tile(np.eye(4),(d['frames'][0]['bones'].__len__()//16,1,1))
RT,RB=cat(tops,I),cat(bot,I);oT,oB=outside(rest,*RT),outside(rest,*RB)
under_t=(y>1.0)&(y<1.27)&(ax<.45)&(oT<.0)&(oT>-.05);under_b=(y>.22)&(y<.95)&(oB<0)&(oB>-.05)
print('pod kurtką',under_t.sum(),'pod spodniami',under_b.sum(),'zgodność pozycji pliku i gry mm',None)
tri=np.concatenate([body[0]['t'],body[1]['t']+len(body[0]['p'])]);own=np.r_[np.zeros(len(body[0]['t'])),np.ones(len(body[1]['t']))]
_,w=np.unique(np.round(rest/2e-6).astype(int),axis=0,return_inverse=True);w=w.ravel();T=w[tri]
E={}
for k,t in enumerate(T):
    for i in range(3):E.setdefault(tuple(sorted((t[i],t[(i+1)%3]))),[]).append(k)
rim=np.array([e for e,v in E.items() if len(v)==2 and own[v[0]]!=own[v[1]]]);rep=np.zeros(w.max()+1,int);rep[w]=np.arange(len(w))
L0=np.linalg.norm(rest[rep[rim[:,0]]]-rest[rep[rim[:,1]]],axis=1)
twins=[np.flatnonzero(w==k) for k in np.unique(rim)]
res={}
for f in d['frames']:
    B=np.array(f['bones']).reshape(-1,4,4);P=np.concatenate([skin(q,B) for q in body])
    gap=max(np.ptp(P[t],axis=0).max() for t in twins)
    ot,ob=outside(P[under_t],*cat(tops,B)),outside(P[under_b],*cat(bot,B))
    L=np.linalg.norm(P[rep[rim[:,0]]]-P[rep[rim[:,1]]],axis=1)
    grp=lambda n:np.bincount(np.unique(rim,return_inverse=True)[1].ravel())
    res.setdefault(f['name'],[]).append((ot,ob,gap,L.sum()/L0.sum(),np.percentile(L/L0,[1,99])))
for n,r in res.items():
    o=[]
    for k in(0,1):
        v=np.concatenate([x[k] for x in r]);z=v[v>.001]
        o.append('%s: ponad 1 mm %.1f%% miejsc, mediana z nich %.1f, p95 %.1f, najwięcej %.1f mm'%(('kurtka','spodnie')[k],100*len(z)/len(v),*( (np.median(z)*1000,np.percentile(z,95)*1000,z.max()*1000) if len(z) else (0,0,0))))
    print(n,len(r),'klatek |',' | '.join(o),'| rozejście brzegu warstwy i skóry mm %.6f'%(max(x[2] for x in r)*1000),'| długość brzegów ×%.3f..%.3f, pojedyncze krawędzie p1 %.2f p99 %.2f'%(min(x[3] for x in r),max(x[3] for x in r),min(x[4][0] for x in r),max(x[4][1] for x in r)))
print('gdzie (spoczynek, mm), ponad 10 mm:')
for n,r in res.items():
    for k,u in((0,under_t),(1,under_b)):
        m=np.max([x[k] for x in r],0)>.010;q=rest[u][m]
        if len(q):
            z=[('pacha/rękaw',(abs(q[:,0])>.13)&(q[:,1]>1.14)),('tors',(abs(q[:,0])<=.13)&(q[:,1]>1.0)),('pas',(q[:,1]<=1.0)&(q[:,1]>.9)),('biodra',(q[:,1]<=.9)&(q[:,1]>.76)),('uda',(q[:,1]<=.76)&(q[:,1]>.56)),('kolana',(q[:,1]<=.56)&(q[:,1]>.45)),('łydki',q[:,1]<=.45)]
            print(n,('kurtka','spodnie')[k],{a_:int(b_.sum()) for a_,b_ in z if b_.sum()})
