# przebicia: ciało nad kurtką/spodniami, ucho i czaszka nad włosami; spoczynek i pozy
from g import *;from scipy.spatial import cKDTree
import m2_poz as Z
gs={k:G(p) for k,p in M.items() if k in('przed','po')}
def smp(P,T,n=3):
    b=np.array([[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]);return (P[T][:,None]*b[None,:,:,None]).sum(2).reshape(-1,3),np.repeat(np.arange(len(T)),4)
def cl(p,a,b,c):
    ab,ac,ap=b-a,c-a,p-a;d1=(ab*ap).sum(1);d2=(ac*ap).sum(1);bp=p-b;d3=(ab*bp).sum(1);d4=(ac*bp).sum(1);cp=p-c;d5=(ab*cp).sum(1);d6=(ac*cp).sum(1)
    va=d3*d6-d5*d4;vb=d5*d2-d1*d6;vc=d1*d4-d3*d2;den=va+vb+vc+1e-20;r=a+ab*(vb/den)[:,None]+ac*(vc/den)[:,None]
    def s(k,v): r[k]=v[k]
    t=((d4-d3)/((d4-d3)+(d5-d6)+1e-20))[:,None];s((va<=0)&(d4>=d3)&(d5>=d6),b+(c-b)*t)
    s((vb<=0)&(d2>=0)&(d6<=0),a+ac*(d2/(d2-d6+1e-20))[:,None]);s((vc<=0)&(d1>=0)&(d3<=0),a+ab*(d1/(d1-d3+1e-20))[:,None])
    s((d6>=0)&(d5<=d6),c);s((d3>=0)&(d4<=d3),b);s((d1<=0)&(d2<=0),a);return r
def sd(pts,P,T,k=12):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
    s,o=smp(P,T);_,i=cKDTree(s).query(pts,k=k);best=np.full(len(pts),9.);sg=np.zeros(len(pts))
    for j in range(k):
        t=T[o[i[:,j]]];r=cl(pts,P[t[:,0]],P[t[:,1]],P[t[:,2]]);d=pts-r;l=np.linalg.norm(d,axis=1);b=l<best-1e-9;best[b]=l[b];sg[b]=(d*n[o[i[:,j]]]).sum(1)[b]/(l[b]+1e-12)
    return best*np.sign(sg),np.abs(sg)
def test(g,A,B,ps,fil=None):
    a=g.find(A)[0];b=g.find(B)[0];Pa,Pb=g.skin(a,ps),g.skin(b,ps);s,o=smp(Pa,a['T']);r0,_=smp(a['P'],a['T'])
    d,c=sd(s,Pb,b['T']);m=(np.abs(d)<.05)&(c>.5)
    if fil is not None:m&=fil(r0)
    return d,m,r0
for nm,ps in Z.P.items():
    for A,B,f in(('Body','Tops',lambda p:(np.abs(p[:,0])<.5)&(p[:,1]<1.27)),('Body','Bottoms',lambda p:(np.abs(p[:,0])<.4)&(p[:,1]>.25)&(p[:,1]<.95)),('Bottoms','Tops',lambda p:p[:,1]>.93)):
        o=[]
        for k,g in gs.items():
            d,m,r=test(g,A,B,ps,f);x=np.where(m,d,-1);j=np.argmax(x);o.append(f'{k} max {x.max()*1000:.1f}mm n>1mm {(x>.001).sum()} @{r[j].round(2).tolist()}')
        print(nm,A,'nad',B,'|',' || '.join(o))
# luz w talii
for k,g in gs.items():
    a=g.find('Body')[0];b=g.find('Tops')[0]; s,_=smp(b['P'],b['T']);s=s[(np.abs(s[:,0])<.165)];d,c=sd(s,a['P'],a['T'])
    for y in np.arange(.96,1.2,.04):
        q=(np.abs(s[:,1]-y)<.02)&(d<.06);print(k,f'{y:.2f}','luz min/med',np.round(np.percentile(d[q],[0,2,50])*1000,1) if q.any() else '-',end='; ')
    print(); u=a['P'][np.unique(a['T'])];q=u[(np.abs(u[:,0])<.16)];print(k,'ciało y w tułowiu',np.histogram(q[:,1],bins=[0,.3,.5,.7,.9,1,1.1,1.2,1.3,1.4])[0])
