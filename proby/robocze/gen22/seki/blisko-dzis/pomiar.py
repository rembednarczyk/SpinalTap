"""Pomiar przed i po: otwór oka, rozstaw, kontur twarzy, miny, materiały, sprężyny."""
import sys,os;HB=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[HB]
from vrmio import *
def m(p):
    v=V(p);J=v.J;fs=J['meshes'][0]['primitives'];C=v.A[fs[0]['attributes']['POSITION']]*[100,100,-100];r={}
    q=V(SRC).J['meshes'][0]['primitives'];s=V(SRC);T=s.A[q[7]['indices']].reshape(-1,3) # te same indeksy wierzchołków we wszystkich trzech plikach
    E=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);k=np.unique((s.A[0]*100).round(3),axis=0,return_inverse=True)[1].ravel();Ek=np.sort(k[E],1);u,i,c=np.unique(Ek,axis=0,return_index=True,return_counts=True);b=np.unique(E[i[c==1]]);S0=s.A[0]*[100,100,-100];b=b[(S0[b,0]>1.5)&(S0[b,0]<7)&(S0[b,1]>142.5)&(S0[b,1]<147.5)&(S0[b,2]>4)]
    e=C[b];r['otwór oka cm']=((e[:,0].max()-e[:,0].min()).round(2),(e[:,1].max()-e[:,1].min()).round(2));ir=np.unique(s.A[q[5]['indices']]);I=C[ir];r['rozstaw środków tęczówek cm']=round(float(I[I[:,0]>0][:,0].max()+I[I[:,0]>0][:,0].min()),2);I=I[I[:,0]>0];r['tęczówka cm']=(np.ptp(I[:,0]).round(2),np.ptp(I[:,1]).round(2))
    F=C[np.unique(T)];F=F[F[:,2]>-1];r['szerokość twarzy cm na y']={y:round(float(2*np.abs(F[np.abs(F[:,1]-y)<.6][:,0]).max()),2) for y in(136,138,140,142,145)};r['czubek brody y']=round(float(F[F[:,2]>5][:,1].min()),2)
    r['trójkąty']=sum(v.A[a['indices']].size//3 for M in J['meshes'] for a in M['primitives']);r['materiały']=len(J['materials']);r['prymitywy']=[len(M['primitives']) for M in J['meshes']];r['miny']={g['name']:[b['index'] for b in g['binds']] for g in J['extensions']['VRM']['blendShapeMaster']['blendShapeGroups'] if g['binds']};r['grupy sprężyn']=len(J['extensions']['VRM']['secondaryAnimation']['boneGroups']);r['MB']=round(os.path.getsize(p)/1e6,2)
    return r,v
R={}
for n,p in(('dziś',SRC),('wariant 1',HB+'../po/v1.vrm'),('dopracowany',HB+'seki-glowa.vrm')):
    r,v=m(p);R[n]=v;print('##',n)
    for k,w in r.items(): print('  ',k,w)
a,b=R['wariant 1'],R['dopracowany'];A=lambda v,i:v.A[v.J['meshes'][i]['primitives'][0]['attributes']['POSITION']]
print('położenia głowy identyczne',np.array_equal(A(a,0),A(b,0)),'włosów',np.array_equal(A(a,2),A(b,2)[:len(A(a,2))]),'ciała',np.array_equal(A(a,1),A(b,1)[:len(A(a,1))]))
for i,n in enumerate(('blink','a','i','u','e','o')): x=lambda v:v.A[v.J['meshes'][0]['primitives'][0]['targets'][i]['POSITION']];print(n,'ten sam kształt' if np.array_equal(x(a),x(b)) else 'skala %.2f'%(np.abs(x(b)).max()/np.abs(x(a)).max()))
w=[v.A[v.J['meshes'][2]['primitives'][0]['attributes'][k]] for v in(a,b) for k in('JOINTS_0','WEIGHTS_0')];print('wagi włosów te same',np.array_equal(w[0],w[2][:len(w[0])]) and np.array_equal(w[1],w[3][:len(w[1])]))
for M in b.J['meshes']:
    for q in M['primitives']:
        mm=b.J['materials'][q['material']];print(mm['name'],mm.get('alphaMode'),b.img(b.tex(q['material'])).size,b.A[q['indices']].size//3)
