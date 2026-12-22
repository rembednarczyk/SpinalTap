from kontrola1 import *
def full(m):
    N=m.J['nodes'];par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
    def wp(i):
        v=np.zeros(3)
        while i is not None: v+=np.array(N[i].get('translation',[0,0,0]));i=par.get(i)
        return v
    return {n.get('name'):wp(i) for i,n in enumerate(N)},par
Ro=lambda ax,d:(lambda c,s:np.array([[1,0,0],[0,c,-s],[0,s,c]]) if ax=='x' else np.array([[c,-s,0],[s,c,0],[0,0,1]]))(np.cos(np.radians(d)),np.sin(np.radians(d)))
def skin(m,node,q,pose):
    N=m.J['nodes'];W,par=full(m);par_=par
    mats={}
    def g(i):
        if i in mats:return mats[i]
        n=N[i];L=np.eye(4);L[:3,3]=n.get('translation',[0,0,0]);
        if n.get('name') in pose:L[:3,:3]=pose[n['name']]
        mats[i]=(g(par[i])@L) if i in par else L;return mats[i]
    sk=m.J['skins'][node['skin']];J=sk['joints'];IB=m.a(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    M=np.stack([g(j)@IB[k] for k,j in enumerate(J)])
    P=m.a(q['attributes']['POSITION']).astype(float);w=m.a(q['attributes']['WEIGHTS_0']).astype(float);jj=m.a(q['attributes']['JOINTS_0']).astype(int)
    H=np.c_[P,np.ones(len(P))];return np.einsum('nk,nkij,nj->ni',w,M[jj],H)[:,:3]
ms={k:M(R+p) for k,p in (('przed','ostatni-kurs/seki-ostatni-kurs_po.vrm'),('po','spodnie-2/seki.vrm'),('dok','spodnie-2/seki-docelowe.vrm'))}
get=lambda m,s:[(n,nm,q) for n,nm,q in m.prims() if s in nm][0]
for k in('przed','po'):
    m=ms[k];W,par=full(m);print('==',k)
    print(' wzrost',max(m.a(q['attributes']['POSITION'])[np.unique(m.a(q['indices']))][:,1].max() for _,_,q in m.prims()),' głowa y',W['J_Bip_C_Head'].round(4))
    n,nm,q=get(m,'Bottoms');P=m.a(q['attributes']['POSITION']).astype(float);T=m.a(q['indices']).reshape(-1,3);jn=[m.J['nodes'][j]['name'] for j in m.J['skins'][n['skin']]['joints']];w=m.a(q['attributes']['WEIGHTS_0']);Q=m.a(q['attributes']['JOINTS_0']);u=np.unique(T)
    s={};[s.__setitem__(jn[j],s.get(jn[j],0)+float(w[u][Q[u][:,a]==j,a].sum())) for a in range(4) for j in np.unique(Q[u][:,a])]
    print(' wagi spodni',{a:round(b) for a,b in sorted(s.items(),key=lambda t:-t[1]) if b>.5})
    L=np.isin(Q,[i for i,x in enumerate(jn) if '_L_' in x]);RR=np.isin(Q,[i for i,x in enumerate(jn) if '_R_' in x]);wl=(w*L).sum(1);wr=(w*RR).sum(1);X=P[:,0];dl='L' if wl[X>.06].sum()>wr[X>.06].sum() else 'R';a,b=(wl,wr) if dl=='L' else (wr,wl)
    print(' x>0 =',dl,'przeciwna noga >0.2 dla |x|>4cm',int(((X>.04)&(b>.2)|(X<-.04)&(a>.2)).sum()))
    for nmr,pose in(('stoi',{}),('udo 95 przód kolano 110',{'J_Bip_L_UpperLeg':Ro('x',95),'J_Bip_R_UpperLeg':Ro('x',95),'J_Bip_L_LowerLeg':Ro('x',-110),'J_Bip_R_LowerLeg':Ro('x',-110)}),('udo -95 (znak)',{'J_Bip_L_UpperLeg':Ro('x',-95),'J_Bip_R_UpperLeg':Ro('x',-95),'J_Bip_L_LowerLeg':Ro('x',110),'J_Bip_R_LowerLeg':Ro('x',110)}),('wykrok 40/-30',{'J_Bip_L_UpperLeg':Ro('x',40),'J_Bip_R_UpperLeg':Ro('x',-30)})):
        S=skin(m,n,q,pose);E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);l0=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);l1=np.linalg.norm(S[E[:,0]]-S[E[:,1]],axis=1);kk=l0>.004;z=l1[kk]/l0[kk];i=np.argsort(-z)[:2]
        ar=lambda V:np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1)/2
        ra=ar(S)/np.maximum(ar(P),1e-9);big=ar(P)>1e-5
        kn=S[(np.abs(P[:,1]-.52)<.02)&(X>0)].mean(0)
        print('  ',nmr,'kolano xyz',kn.round(2),'p99 %.2f max %.2f >1.5: %.2f%%'%(np.percentile(z,99),z.max(),(z>1.5).mean()*100),'zgniecione <0.5: %.2f%%'%((z<.5).mean()*100),'gdzie',P[E[kk][i,0]].round(2).tolist())
        if nmr!='stoi':
            # zapadanie bioder: objetosc przekroju miednicy (siatka y .85-.95) i minimalna odległość tkaniny od osi kości
            pass
# twarz
a,b=ms['przed'],ms['po'];Wa,_=full(a);Wb,_=full(b);c=Wa['J_Bip_C_Head'];c2=Wb['J_Bip_C_Head'];print('głowa staw',c,c2)
for s in('Face_00_SKIN','EyeWhite','EyeIris','Eyeline','Brow','Mouth','Hair'):
    try:_,nm,q=get(a,s);_,nb,r=get(b,s)
    except IndexError:print(s,'brak');continue
    A=a.a(q['attributes']['POSITION'])[np.unique(a.a(q['indices']))].astype(float);B=b.a(r['attributes']['POSITION'])[np.unique(b.a(r['indices']))].astype(float)
    print(s,len(A),len(B),end=' ')
    if len(A)==len(B):
        A0,B0=A-A.mean(0),B-B.mean(0);sc=(A0*B0).sum()/(A0*A0).sum();res=np.linalg.norm(B0-sc*A0,axis=1);print('skala %.5f reszta max %.4f mm  p99 %.4f'%(sc,res.max()*1000,np.percentile(res,99)*1000),end=' ')
    ia,ib=[np.asarray(m.img(next(x for x in m.J['materials'] if x['name']==n)).convert('RGBA')).astype(int) for m,n in((a,nm),(b,nb))];print('tekstura maks różnica',np.abs(ia-ib).max() if ia.shape==ib.shape else (ia.shape,ib.shape), 'morfy',len(q.get('targets',[])),len(r.get('targets',[])))
for s in('Tops','Shoes','Body'):
    _,nm,q=get(a,s);_,nb,r=get(b,s);A=a.a(q['attributes']['POSITION'])[np.unique(a.a(q['indices']))];B=b.a(r['attributes']['POSITION'])[np.unique(b.a(r['indices']))];print(s,len(A),len(B),'najbliższe punkty mm p50/p99/max',[(np.percentile(cKDTree(y).query(x)[0]*1000,(50,99,100))).round(2).tolist() for x,y in((A,B),(B,A))])
    if s=='Tops' or s=='Shoes':
        ia,ib=[np.asarray(m.img(next(x for x in m.J['materials'] if x['name']==n)).convert('RGB')).astype(int) for m,n in((a,nm),(b,nb))];print('   tekstura różnych pikseli %',(np.abs(ia-ib).max(-1)>8).mean()*100 if ia.shape==ib.shape else 'inny rozmiar')
print('materiały',[ [x['name'] for x in ms[k].J['materials']]==[x['name'] for x in ms['przed'].J['materials']] for k in ms],'wezly',[len(ms[k].J['nodes']) for k in ms])
sb=lambda m:json.dumps(m.J['extensions']['VRM'].get('secondaryAnimation'),sort_keys=True)
import json
print('sprężyny te same',sb(a)==sb(b))
