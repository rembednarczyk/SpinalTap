"""Każda część osobno na ciele: ile pikseli ciała wychodzi tam, gdzie część powinna zakrywać, i ile widać spodu materiału (tył trójkąta). 14 stron, ręce poziomo i opuszczone."""
import sys;sys.path.insert(0,"/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e14b")
from lib import *
import wardrobe
d,runs=pickle.load(open('szafa.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=d
body=[q for q in f.unseen if q.mesh=='Cialo.baked']
def cover(n,p):
    x,y,z=abs(p[:,0]),p[:,1],p[:,2];b=np.clip((z+.03)/.05,0,1)
    if n=='spodnie': return (y>.165)&(y<.955)&(x<.25)
    if n=='buty': return y<.225
    if n=='bluzka': return (y>.90)&(x<.25)&(y<np.interp(x,*wardrobe.NECK)*(1-b)+np.interp(x,*wardrobe.NAPE)*b-.012)
    return (y>.945)&(p[:,0]<.40)&(p[:,0]>-.51)&((y<1.20)|(x>.10))
import raster
for n in (sys.argv[1].split(',') if len(sys.argv)>1 else ['bluzka','spodnie','buty','kurtka']):
    own=[q for q in f.unseen if q.extras.get('czesc')==n]
    for deg in (0,48):
        P=[];T=[];R=[];o=0
        for q in body+own: p,_=down(f,q,deg);P.append(p);R.append(q.p);T.append(q.t+o);o+=len(p)
        nb=sum(len(q.t) for q in body);P,T,R=map(np.concatenate,(P,T,R));tot=back=seen=0;where=[];wb_=[]
        for turn,tilt in [(a,0) for a in range(0,360,45)]+[(0,89),(0,-89),(45,40),(225,40),(45,-40),(225,-40)]:
            k,s=raster.shot(P,T,turn,(0,.8,0),.85,(1000,1000),tilt)
            m=k>=0;tri=k[m];sh=s[m];at=np.einsum('nk,nkc->nc',sh,R[T[tri]])
            b=tri<nb;seen+=(~b).sum();C_=b&cover(n,at)
            V=P[T[tri]];N=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);
            a,e=np.radians(turn),np.radians(tilt)
            wb_.append((turn,tilt,N,~b,at,C_))
        # kierunek widoku: ten zwrot, przy którym tyły są w mniejszości na ciele
            from itertools import product
        for turn,tilt,N,g,at,C_ in wb_:
            a,e=np.radians(turn),np.radians(tilt);best=None
            for sa,se in product((1,-1),(1,-1)):
                v=np.array([sa*np.sin(a)*np.cos(e),se*np.sin(e),-np.cos(a)*np.cos(e)]);f_=(N@v)<0
                r=f_[~g].mean() if (~g).any() else 0
                if best is None or r<best[0]: best=(r,f_)
            z=best[1]&g;back+=z.sum();c=C_&~best[1];tot+=c.sum();where.append(at[c])
            globals().setdefault('B',[]).append(at[z])
        w=np.concatenate(where);bb=np.concatenate(B);B.clear()
        h=lambda w:sorted(((c,tuple((u*40).astype(int))) for u,c in zip(*np.unique(np.round(w/.04).astype(int),axis=0,return_counts=True))),reverse=True)[:6]
        print(f'{n} ręce {deg}: ciało przez materiał {tot} z {seen} px, spód materiału {back} px');print('   ciało mm:',h(w));print('   spód mm:',h(bb))
