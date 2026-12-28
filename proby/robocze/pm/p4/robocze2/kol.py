import json,numpy as np
from scipy.spatial import cKDTree
o=json.load(open('g/sonda.json')); C=[];nm=[]
for r in o:
    T=np.array(r[1:]).reshape(3,3)
    for a,b in((0,1),(1,2),(2,0)):
        n=max(1,int(np.linalg.norm(T[a]-T[b])/.05)); q=T[a]+(T[b]-T[a])*np.linspace(0,1,n+1)[:,None]; C.append(q)
    m=int(np.sqrt(np.linalg.norm(np.cross(T[1]-T[0],T[2]-T[0])))/.1)
C=np.concatenate(C); C=C[C[:,2]<-72.62]   # bez samego lica
for w in('rzezba','plaska','mural'):
    d=json.load(open(f'g/{w}-gra.json')); P=np.array(d['p']).reshape(-1,3,3); S=np.concatenate([P[:,0],P[:,1],P[:,2],P.mean(1),(P[:,0]+P[:,1])/2,(P[:,1]+P[:,2])/2,(P[:,0]+P[:,2])/2]); S=S[S[:,2]<-72.56]
    dd,_=cKDTree(S).query(C); b=C[dd<.06]; u=np.unique(np.round(b,1),axis=0); print(w,len(b),u[:25].tolist())
