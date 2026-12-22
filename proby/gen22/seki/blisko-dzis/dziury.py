"""Wycina dziury (alfa < 0,5) geometrią i ustawia pełną alfę: główna gałąź gry maluje takie teksele na ciemny fiolet zamiast je pominąć."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
def _dense(J,W,nj):
    D=np.zeros((len(J),nj),np.float32)
    for k in range(4): np.add.at(D,(np.arange(len(J)),J[:,k].astype(int)),W[:,k])
    return D
def wytnij(v,q,poziom=1,prog=.5,marg=1.2):
    """q: prymityw glTF z osobną listą trójkątów. Zwraca liczby trójkątów przed i po."""
    J=v.J;si=v.tex(q['material']);im=np.asarray(v.img(si));A=im[...,3].astype(np.float32)/255;h,w=A.shape
    if A.min()>=prog: return None
    ok=A>=prog;S=nd.distance_transform_edt(ok)-nd.distance_transform_edt(~ok)-marg # teksele w głąb pełnego pola
    a=q['attributes'];T=v.A[q['indices']].reshape(-1,3).astype(int);u,j=np.unique(T,return_inverse=True);T=j.reshape(-1,3);n0=len(T)
    X={k:v.A[i][u].astype(np.float64) for k,i in a.items()};jw='JOINTS_0' in X
    if jw: nj=int(X['JOINTS_0'].max())+1;X['WD']=_dense(X['JOINTS_0'],X['WEIGHTS_0'],nj);del X['JOINTS_0'],X['WEIGHTS_0']
    tg=[{k:v.A[i][u].astype(np.float64) for k,i in t.items()} for t in q.get('targets',[])]
    f=lambda U:nd.map_coordinates(S,[(U[:,1]%1.0000001)*h-.5,(U[:,0]%1.0000001)*w-.5],order=1,mode='nearest')
    B=np.array([(i,k,12-i-k) for i in range(13) for k in range(13-i)],float)/12
    def zakres(T): s=f(np.einsum('kj,njc->nkc',B,X['TEXCOORD_0'][T]).reshape(-1,2)).reshape(len(T),-1);return s.min(1),s.max(1)
    def dodaj(pary,t):
        for D in [X]+tg:
            for k in D: D[k]=np.concatenate([D[k],D[k][pary[:,0]]*(1-t)[:,None]+D[k][pary[:,1]]*t[:,None]])
    lo,hi=zakres(T);T_ok=[T[lo>0]];C=T[(lo<=0)&(hi>0)]
    for _ in range(poziom):
        if not len(C): break
        E=np.concatenate([C[:,[0,1]],C[:,[1,2]],C[:,[2,0]]]);uq,ix=np.unique(np.sort(E,1),axis=0,return_inverse=True);b=len(X['POSITION']);dodaj(uq,np.full(len(uq),.5));m=(ix.ravel()+b).reshape(3,-1).T
        C=np.concatenate([np.stack([C[:,0],m[:,0],m[:,2]],1),np.stack([m[:,0],C[:,1],m[:,1]],1),np.stack([m[:,2],m[:,1],C[:,2]],1),m]);lo,hi=zakres(C);T_ok.append(C[lo>0]);C=C[(lo<=0)&(hi>0)]
    if len(C):
        d=f(X['TEXCOORD_0']);d=np.where(np.abs(d)<1e-4,-1e-4,d);s=d[C]>0;P=[];t=[];ed={};b=len(X['POSITION'])
        def mid(i,k):
            key=(min(i,k),max(i,k))
            if key not in ed: ed[key]=b+len(P);P.append((i,k));t.append(d[i]/(d[i]-d[k]))
            return ed[key]
        R=[];T_ok.append(C[s.all(1)])
        for c,m in zip(C,s):
            z=m.sum()
            if z in(0,3): continue
            r=int(np.nonzero(m)[0][0]) if z==1 else int(np.nonzero(~m)[0][0]);x,y,e=c[r],c[(r+1)%3],c[(r+2)%3]
            if z==1: R.append((x,mid(x,y),mid(x,e)))
            else: p_,q_=mid(x,y),mid(x,e);R+=[(p_,y,e),(p_,e,q_)]
        if P: dodaj(np.array(P),np.array(t))
        if R: T_ok.append(np.array(R))
    T=np.concatenate(T_ok);k,j=np.unique(T,return_inverse=True);T=j.reshape(-1,3)
    for D in [X]+tg:
        for n in D: D[n]=D[n][k]
    X['NORMAL']/=np.linalg.norm(X['NORMAL'],axis=1,keepdims=True)+1e-12
    if jw:
        W=X.pop('WD');o=np.argsort(-W,1)[:,:4];w4=np.take_along_axis(W,o,1);w4[w4<1e-4]=0;w4/=w4.sum(1,keepdims=True);X['JOINTS_0']=np.where(w4>0,o,0).astype(np.uint16);X['WEIGHTS_0']=w4
    ty=dict(TEXCOORD_0='VEC2',JOINTS_0='VEC4',WEIGHTS_0='VEC4');mk=lambda k,x:v.add(np.ascontiguousarray(x,np.uint16 if k=='JOINTS_0' else np.float32),ty.get(k,'VEC3'))
    q['attributes']={k:mk(k,x) for k,x in X.items()}
    if tg: q['targets']=[{k:mk(k,x) for k,x in t.items()} for t in tg]
    q['indices']=v.add(np.ascontiguousarray(T,np.uint32).ravel(),'SCALAR')
    i=nd.distance_transform_edt(S<0,return_distances=False,return_indices=True);v.setimg(si,Image.fromarray(im[...,:3][tuple(i)]));return n0,len(T)
