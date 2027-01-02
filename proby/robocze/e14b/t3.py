exec(open('/tmp/claude-0/s/999399459739/scratchpad/e14b/t2.py').read().split("f=sewn('bluzka')")[0])
game_=game();top=game_.parts['gora'];kk=pieces(top);jac=W.piece(top,kk==np.bincount(kk).argmax())
def outer(p,t,P,TT):
    n=normals(P,TT);c=p[t].mean(1);m=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);_,i=cKDTree(P).query(c);return t[(m*n[i]).sum(1)>0]
def main_(q): k=pieces(q);return W.piece(q,k==np.bincount(k).argmax())
if 'b' in sys.argv[1]:
    f=sewn('bluzka');P,TT=skin_(f);m=main_(one(f,'bluzka')[0]);o=outer(m.p,m.t,P,TT);u=np.unique(o);c=m.p[u]
    dj=sewing.nearest(c,jac.p,jac.t,40)[0];ds=sewing.nearest(c,P,TT,40)[0]
    for nm,s in {'tułów':(c[:,1]>1.0)&(c[:,1]<1.15)&(abs(c[:,0])<.13),'talia dół':(c[:,1]>.93)&(c[:,1]<.95),'rękaw':(abs(c[:,0])>.19)&(abs(c[:,0])<.255),'barki':(c[:,1]>1.25)&(abs(c[:,0])>.1)&(abs(c[:,0])<.15)}.items(): print(nm,s.sum(),'kurtka',mm(np.percentile(dj[s],[2,25,50,75,98])),'skóra',mm(np.percentile(ds[s],[0,2,25,50,75,98,100])))
    e=np.linalg.norm(m.p[m.t[:,0]]-m.p[m.t[:,1]],axis=1);print('krawędzie',mm(np.percentile(e,[50,90,99,100])))
if 's' in sys.argv[1]:
    f=sewn('spodnie');P,TT=skin_(f);q,pads=one(f,'spodnie');k=pieces(q);n=np.bincount(k);m=main_(q);im=np.asarray(q.image.convert('RGB'))
    for i in range(len(n)):
        if i!=n.argmax():
            r=W.piece(q,k==i);h=len(r.p)//2;w=np.linalg.norm(r.p[:h]-r.p[h:],axis=1);print(i,len(r.t),im[int(r.uv[0,1]*im.shape[0]),int(r.uv[0,0]*im.shape[1])].tolist(),mm([w.min(),w.max()]),r.p.min(0).round(4),r.p.max(0).round(4))
    T_=np.linspace(-np.pi,np.pi,9)[:-1]
    for y in (.96,.94,.92,.90,.88,.86):
        a=ring(P,TT,y,lambda c:abs(c[:,0])<.25);b=ring(m.p,m.t,y);print(y,'pas: skóra→zewn',mm(polar(b,np.zeros(2),T_)[0]-polar(a,np.zeros(2),T_)[0]),'grubość',mm(polar(b,np.zeros(2),T_)[0]-polar(b,np.zeros(2),T_)[1]))
    for y in (.235,.226,.22,.21,.2,.19,.18,.17,.16,.154):
        a=ring(P,TT,y,lambda c:(c[:,0]>0)&(c[:,0]<.2));b=ring(m.p,m.t,y,lambda c:c[:,0]>0);mid=(a.min(0)+a.max(0))/2;print(y,'nogawka',mm(polar(b,mid,T_)[0]-polar(a,mid,T_)[0]),'gr',mm(polar(b,mid,T_)[0]-polar(b,mid,T_)[1]))
    for z in (-.06,-.02,.02,.05): 
        h=lambda p,t:.6+wholebody.kneepads.hit(np.array([1e-4,.6,z]),np.array([0,1.,0]),p,t);print('krok',z,round(h(m.p,m.t),4),round(h(P,TT),4),round(h(game_.parts['dol'].p,game_.parts['dol'].t),4))
    gp=game_.parts[f'reszta {BODY}'];a=RUNS['Accessory_02'];old=W.piece(gp,slice(a[0],sum(a)));print('ochraniacze przesunięte',mm(np.percentile(np.linalg.norm(pads.p-old.p,axis=1),[0,50,95,100])) if len(pads.p)==len(old.p) else (len(pads.p),len(old.p)))
if 'u' in sys.argv[1]:
    f=sewn('buty');P,TT=skin_(f);q=one(f,'buty')[0];k=pieces(q);n=np.bincount(k);a=RUNS['Shoes_01'];old=W.piece(game_.parts[f'reszta {BODY}'],slice(a[0],sum(a)));T_=np.linspace(-np.pi,np.pi,13)[:-1]
    print([(int(c),W.piece(q,k==i).p.min(0).round(3).tolist(),W.piece(q,k==i).p.max(0).round(3).tolist()) for i,c in enumerate(n)])
    for y in (.236,.23,.22,.21,.2,.19,.182,.174,.168,.15,.13,.11,.1,.09,.06):
        s=ring(P,TT,y,lambda c:(c[:,0]>0)&(c[:,0]<.2));b=ring(q.p,q.t,y,lambda c:c[:,0]>0);o=ring(old.p,old.t,y,lambda c:c[:,0]>0);mid=(s.min(0)+s.max(0))/2;B=polar(b,mid,T_);print(y,'r',mm(B[0]),'od skóry wewn',mm(B[1]-polar(s,mid,T_)[0]),'więcej niż dziś',mm(B[0]-polar(o,mid,T_)[0]))
if 'k' in sys.argv[1]:
    f=sewn('kurtka');P,TT=skin_(f);q,mk=one(f,'kurtka');k=pieces(q);n=np.bincount(k);print(sorted(n.tolist()));m=main_(q);print(m.p.min(0),m.p.max(0));own,at=sewing.welded(m.p);print('otwarte',len(sewing.rims(own[m.t])),'dziś',len(sewing.rims(sewing.welded(jac.p)[0][jac.t])))
    for z in ('L','P'):
        x=.40 if z=='L' else -.50;b=ring(m.p,m.t,x,axis=0);mid=(b.min(0)+b.max(0))/2;print(x,'mankiet',mm(polar(b,mid,np.linspace(-3,3,8))[0]-polar(b,mid,np.linspace(-3,3,8))[1]))
    o,_=polar(ring(m.p,m.t,.95),np.zeros(2),np.linspace(-.6,.6,7));o2,_=polar(ring(jac.p,jac.t,.95),np.zeros(2),np.linspace(-.6,.6,7));print('dół z tyłu',mm(o),mm(o2));o,_=polar(ring(m.p,m.t,1.0),np.zeros(2),np.linspace(-.6,.6,7));o2,_=polar(ring(jac.p,jac.t,1.0),np.zeros(2),np.linspace(-.6,.6,7));print('wyżej',mm(o-o2))
    for i in range(len(n)):
        r=W.piece(q,k==i)
        if n[i]==144:h=72;w=np.linalg.norm(r.p[:h]-r.p[h:],axis=1);print('linia',mm([w.min(),w.max()]),r.p[:,1].min(),r.p[:,1].max())
