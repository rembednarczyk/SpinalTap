from kontrola2 import *
import io,contextlib
rng=np.random.default_rng(1)
def smp(m,s,n=150000,ymin=None):
    node,nm,q=get(m,s);P=m.a(q['attributes']['POSITION']).astype(float);U=m.a(q['attributes']['TEXCOORD_0']).astype(float);T=m.a(q['indices']).reshape(-1,3)
    A=P[T];ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1);t=rng.choice(len(T),n,p=ar/ar.sum());r=np.sort(rng.random((n,2)),1);b=np.c_[r[:,0],r[:,1]-r[:,0],1-r[:,1]]
    X=(A[t]*b[:,:,None]).sum(1);uv=(U[T][t]*b[:,:,None]).sum(1)%1;im=np.asarray(m.img(next(x for x in m.J['materials'] if x['name']==nm)).convert('RGB')).astype(int);h,w=im.shape[:2]
    return X,im[(uv[:,1]*h).astype(int)%h,(uv[:,0]*w).astype(int)%w]
for s in('Shoes','Body'):
    X,c=smp(ms['przed'],s);Y,d=smp(ms['po'],s);D,i=cKDTree(Y).query(X);D2,_=cKDTree(X).query(Y)
    print(s,'odl. powierzchni mm p50/p99/max',np.percentile(D*1000,(50,99,100)).round(2),np.percentile(D2*1000,(50,99,100)).round(2),'barwa różnica p50/p90/p99',np.percentile(np.abs(c-d[i]).max(1),(50,90,99)))
# ciało: gdzie różni się
X,_=smp(ms['przed'],'Body');Y,_=smp(ms['po'],'Body');D,_=cKDTree(X).query(Y);k=D>.003;print('ciało zmienione y',Y[k][:,1].min() if k.any() else None,Y[k][:,1].max() if k.any() else None)
# kieszenie: grubość paska i ochraniacza wobec spodni w stoi: ile punktów akcesoriów jest pod materiałem
m=ms['po'];nb,nmb,qb=get(m,'Bottoms');na,nma,qa=get(m,'Accessory');Tb=m.a(qb['indices']).reshape(-1,3);Ta=m.a(qa['indices']).reshape(-1,3);PA=m.a(qa['attributes']['POSITION']).astype(float)
def dep(pose,lab):
    B=skin(m,nb,qb,pose);A=skin(m,na,qa,pose);f=np.cross(B[Tb[:,1]]-B[Tb[:,0]],B[Tb[:,2]]-B[Tb[:,0]]);f/=np.linalg.norm(f,axis=1,keepdims=True)+1e-12;c=B[Tb].mean(1)
    ca=A[Ta].mean(1);pa=PA[Ta].mean(1);k=(pa[:,1]<.70)
    d,i=cKDTree(c).query(ca);s=((ca-c[i])*f[i]).sum(1)*1000;s=np.where(d<.03,s,np.nan)
    na_=np.cross(A[Ta[:,1]]-A[Ta[:,0]],A[Ta[:,2]]-A[Ta[:,0]]);na_/=np.linalg.norm(na_,axis=1,keepdims=True)+1e-12;out=(na_*f[i]).sum(1)>.5
    for nz,kk in(('kolana (y<.70)',k&out),('kieszeń/uda .60-.80',(pa[:,1]>.66)&(pa[:,1]<.83)&out),('pas .89-.99',(pa[:,1]>.88)&(pa[:,1]<.99)&out)):
        v=s[kk];v=v[~np.isnan(v)];print('  ',lab,nz,'ścianek zewn.',len(v),'pod materiałem >1mm: %.1f%%'%((v<-1).mean()*100 if len(v) else 0),'najgłębiej %.1f'%(v.min() if len(v) else 0))
for u,k,l in((0,0,'stoi'),(40,60,'krok'),(90,90,'siad'),(60,125,'bieg')):
    dep({'J_Bip_L_UpperLeg':Ro('x',u),'J_Bip_R_UpperLeg':Ro('x',u),'J_Bip_L_LowerLeg':Ro('x',-k),'J_Bip_R_LowerLeg':Ro('x',-k)},l)
# krok w wykroku
for k in('przed','po'):
    m=ms[k];n,nm,q=get(m,'Bottoms');P=m.a(q['attributes']['POSITION']).astype(float);T=m.a(q['indices']).reshape(-1,3);S=skin(m,n,q,{'J_Bip_L_UpperLeg':Ro('x',45),'J_Bip_R_UpperLeg':Ro('x',-30)});E=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0);l0=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);l1=np.linalg.norm(S[E[:,0]]-S[E[:,1]],axis=1);kk=(l0>.002);z=l1/np.maximum(l0,1e-9);b=kk&(z>2.5);print(k,'wykrok krawędzi >2.5x',b.sum(),'najdłuższa po rozciągnięciu mm',(l1[b].max()*1000).round(1) if b.any() else 0,'z',(l0[b][l1[b].argmax()]*1000).round(1) if b.any() else 0)
