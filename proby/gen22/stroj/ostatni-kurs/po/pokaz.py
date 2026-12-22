"""Wczytanie VRM z pozą i render arkuszowy całej postaci."""
import sys,os;H=os.path.dirname(os.path.abspath(__file__))+'/';PO=H+'../../../seki/po/';sys.path[:0]=[H,PO]
import numpy as np,pickle
from vrmio import V,SRC,ORD
import gbr2
from gbr2 import *
gbr2.TONES.update(skinF=(hx('#a6706d'),hx('#784c58')),hairF=(hx('#8088a4'),hx('#5c6480')))
def Rx(a): a=np.radians(a);return np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
def Ry(a): a=np.radians(a);return np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
def Rz(a): a=np.radians(a);return np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]])
def lr(n,L,mir=np.diag([-1,1,1])): return {f'J_Bip_L_{n}':L,f'J_Bip_R_{n}':mir@L@mir}
STOI={**lr('Shoulder',Rz(5)),**lr('UpperArm',Rx(4)@Rz(64)),**lr('LowerArm',Rz(7)@Ry(0)),**lr('Hand',np.eye(3)),**lr('UpperLeg',Rz(-1.5))}
for s in 'LR':
    for f_ in('Index','Middle','Ring','Little'):
        for k in(1,2,3): STOI[f'J_Bip_{s}_{f_}{k}']=Rz((14 if s=='L' else -14))
def poza(v,pose):
    J=v.J;N=J['nodes'];M={}
    def walk(i,m):
        c=v.wpos(i);R=pose.get(N[i]['name']);
        if R is not None: L=np.eye(4);L[:3,:3]=R;L[:3,3]=c-R@c;m=m@L
        M[i]=m
        for k in N[i].get('children',[]): walk(k,m)
    kids={c for n in N for c in n.get('children',[])}
    for i in range(len(N)):
        if i not in kids: walk(i,np.eye(4))
    return M
PIERS=False # pierścienie wszczepu z gry (loadout.ts: 5 i 11 cm od nadgarstka, średnica 7 cm, grubość 1,4 cm, cyberCopper)
def pierscienie(v,M):
    ix={n.get('name'):i for i,n in enumerate(v.J['nodes'])};h=v.wpos(ix['J_Bip_R_Hand']);e=v.wpos(ix['J_Bip_R_LowerArm']);d=(e-h)/np.linalg.norm(e-h);a=np.cross(d,[0,1,0]);a/=np.linalg.norm(a);b=np.cross(d,a);PP=[];NN=[];TT=[];o=0;n,m=28,10
    for s in(.05,.11):
        c=h+d*s;u=np.linspace(0,2*np.pi,n,endpoint=False);w=np.linspace(0,2*np.pi,m,endpoint=False);U,W=[q.ravel() for q in np.meshgrid(u,w,indexing='ij')];r=np.cos(U)[:,None]*a+np.sin(U)[:,None]*b;N=r*np.cos(W)[:,None]+d*np.sin(W)[:,None];P=c+r*.035+N*.007;T=[]
        for i in range(n):
            for j in range(m): p,q,x,y=i*m+j,((i+1)%n)*m+j,i*m+(j+1)%m,((i+1)%n)*m+(j+1)%m;T+=[(p,q,x),(q,y,x)]
        PP.append(P);NN.append(N);TT.append(np.array(T)+o);o+=len(P)
    P=np.concatenate(PP);N=np.concatenate(NN);m4=M[ix['J_Bip_R_LowerArm']];P=P@m4[:3,:3].T+m4[:3,3];N=N@m4[:3,:3].T
    return Part('pierścienie',P,N,None,np.concatenate(TT),Mat(None,hx('#c47a45'),kind='shell',grp=9,spec=.8))
def wczytaj(path,pose=STOI,morph=None,over=None,bez=()):
    v=V(path);J,A=v.J,v.A;M=poza(v,pose);op=[];tr=[];cache={};over=over or {}
    for node in J['nodes']:
        if 'mesh' not in node: continue
        m=J['meshes'][node['mesh']];jm=np.stack([M[j] for j in J['skins'][node['skin']]['joints']])
        for q in m['primitives']:
            a=q['attributes'];mm=J['materials'][q['material']];nm=mm['name']
            if 'EyeExtra' in nm or any(b in nm for b in bez): continue
            P=A[a['POSITION']].astype(np.float64).copy();T=A[q['indices']].reshape(-1,3).astype(np.int64)
            for k,w in (morph or {}).items():
                if 'targets' in q: P=P+w*A[q['targets'][k]['POSITION']]
            u,i=np.unique(T,return_inverse=True);T=i.reshape(-1,3).astype(np.int32);W=A[a['WEIGHTS_0']][u].astype(float);W/=np.maximum(W.sum(1,keepdims=True),1e-9);X=(jm[A[a['JOINTS_0']][u].astype(int)]*W[...,None,None]).sum(1)
            P=np.einsum('nij,nj->ni',X[:,:3,:3],P[u])+X[:,:3,3];Nn=np.einsum('nij,nj->ni',X[:,:3,:3],A[a['NORMAL']][u]);Nn=np.nan_to_num(Nn);U=A[a['TEXCOORD_0']][u]
            si=v.tex(q['material']);c=mm['pbrMetallicRoughness'].get('baseColorFactor',[1,1,1])[:3];kind='hair' if 'HAIR' in nm else 'skin' if 'SKIN' in nm else 'cloth';g=1 if 'SKIN' in nm or 'Mouth' in nm or 'EYE' in nm else 2 if 'HAIR' in nm else {'Tops':3,'Botto':4,'Shoes':5,'Acces':6}.get(next((k for k in('Tops','Botto','Shoes','Acces') if k in nm),''),3)
            ov=next((o for k,o in over.items() if k in nm),{});tx=ov.get('tex')
            if tx is None: tx=cache.setdefault(si,np.asarray(v.img(si)))
            k=[j for j,w in enumerate(ORD) if w in nm]
            if k and (not over or 'FaceEyeline' in nm): tr.append((k[0],Part(nm,P,Nn,U,T,Mat(tx,c,alpha=True,zb=.0015+.0006*k[0]))));continue
            fl='EYE' in nm or 'Mouth' in nm
            op.append(Part(nm,P,Nn,U,T,Mat(tx,c,kind=ov.get('kind',kind),grp=g,ink=0 if fl else ov.get('ink',1),mask='HAIR' in nm or not over,unlit=.85 if fl else 0,cast=not fl,recv=ov.get('recv',True) and not fl,bias=ov.get('bias'),crease=.0)))
    if PIERS and any(k in path for k in('ok','A_po','kurs')): op.append(pierscienie(v,M))
    return op+[p for _,p in sorted(tr,key=lambda t:t[0])]
def laduj(n,pose=STOI,**k):
    if n=='dzis': return wczytaj(SRC,pose,**k)
    if n=='A_po': return wczytaj(H+'../../A_po.vrm',pose,over=pickle.load(open(H+'../../A_po.pkl','rb')),**k)
    return wczytaj(H+f'{n}.vrm',pose,over=pickle.load(open(H+f'{n}.pkl','rb')),**k)
def cala(ps,yaw,size=900,w=None,ss=2,**k): return render(ps,yaw,size=size,w=w or int(size*.50),ss=ss,target=(0,.81,0),dist=5.,h=1.78,sbox=2.0,bias0=.006,inkw=k.pop('inkw',.9),**k)
def pas(ps,yaw,size=700,y=1.22,h=.86,**k): return render(ps,yaw,size=size,ss=2,target=(0,y,0),dist=3.,h=h,sbox=1.1,bias0=.005,inkw=k.pop('inkw',.8),**k)
