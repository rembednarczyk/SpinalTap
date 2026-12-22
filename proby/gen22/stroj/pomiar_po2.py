import sys;S='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/';sys.path[:0]=[S]
from pokaz import *
from vrmio import V
from collections import defaultdict
def dane(p):
    v=V(p);J=v.J;o=[]
    for node in J['nodes']:
        if 'mesh' not in node: continue
        for q in J['meshes'][node['mesh']]['primitives']:
            a=q['attributes'];nm=J['materials'][q['material']]['name']
            o.append((nm,node['skin'],v.A[a['POSITION']].astype(float),v.A[a['JOINTS_0']].astype(int),v.A[a['WEIGHTS_0']].astype(float),v.A[q['indices']].reshape(-1,3).astype(int),v.A[a['TEXCOORD_0']].astype(float)))
    return v,o
def loops(P,T):
    _,k=np.unique(np.round(P/1e-4).astype(np.int64),axis=0,return_inverse=True);k=k.ravel();T=k[T];C=np.zeros((k.max()+1,3));C[k]=P
    T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])];d=defaultdict(int)
    for t in T:
        for i in range(3): e=(min(t[i],t[(i+1)%3]),max(t[i],t[(i+1)%3]));d[e]+=1
    E=[e for e,c in d.items() if c==1];par={}
    def f(x):
        while par.setdefault(x,x)!=x: x=par[x]
        return x
    for a,b in E: par[f(a)]=f(b)
    g=defaultdict(list)
    for a,b in E: g[f(a)].append((a,b))
    r=[]
    for es in g.values(): L=sum(np.linalg.norm(C[a]-C[b]) for a,b in es);c=C[list({x for e in es for x in e})];r.append((round(L*100,1),np.round(c.min(0),3).tolist(),np.round(c.max(0),3).tolist()))
    return sorted(r,reverse=True)
def skin(v,x,pose):
    M=poza(v,pose);jm=np.stack([M[j] for j in v.J['skins'][x[1]]['joints']]);W=x[4]/np.maximum(x[4].sum(1,keepdims=True),1e-9);X=(jm[x[3]]*W[...,None,None]).sum(1);return np.einsum('nij,nj->ni',X[:,:3,:3],x[2])+X[:,:3,3]
KUC={**STOI,'J_Bip_L_UpperLeg':Rx(95),'J_Bip_L_LowerLeg':Rx(-95),'J_Bip_R_UpperLeg':Rx(95),'J_Bip_R_LowerLeg':Rx(-100)}
KUC2={**STOI,'J_Bip_L_UpperLeg':Rx(-95),'J_Bip_L_LowerLeg':Rx(95),'J_Bip_R_UpperLeg':Rx(-95),'J_Bip_R_LowerLeg':Rx(100)}
if __name__=='__main__':
  for n in('A','A_po','B','B_po','C','C_po'):
    v,o=dane(S+n+'.vrm');print('=====',n)
    D={}
    for x in o:
        for k in('Tops','Bottoms','Accessory','Shoes'):
            if k in x[0]: D[k]=x
    for k,x in D.items():
        L=loops(x[2],x[5]);print(k,'petle brzegu',len(L));[print('   ',l) for l in L[:9]]
    P=np.concatenate([D[k][2][np.unique(D[k][5])] for k in D if k in('Tops','Bottoms')])
    for nm,y0,y1 in(('barki',1.20,1.27),('talia',.98,1.08),('biodra',.80,.92)):
        q=P[(P[:,1]>y0)&(P[:,1]<y1)&(np.abs(P[:,0])<.22)];print(nm,'szer cm',round((q[:,0].max()-q[:,0].min())*100,1),'gleb',round((q[:,2].max()-q[:,2].min())*100,1))
    # rekaw: promien przy 5 i 11 cm od nadgarstka
    N=v.J['nodes'];ix={m.get('name'):i for i,m in enumerate(N)};h=v.wpos(ix['J_Bip_R_Hand']);e=v.wpos(ix['J_Bip_R_LowerArm']);d=(e-h)/np.linalg.norm(e-h);T=D['Tops'];p=T[2][np.unique(T[5])]
    s=(p-h)@d;r=np.linalg.norm(p-h-s[:,None]*d,axis=1);sd=np.sign(h[0]);print('rekaw prawy konczy sie cm od nadgarstka',round(s[(p[:,0]*sd>.3)].min()*100,1))
    for a in(.05,.11): k=(abs(s-a)<.012)&(p[:,0]*sd>.3)&(r<.12);print('  promien rekawa przy',a,(r[k].min().round(4),r[k].max().round(4)) if k.any() else 'brak rekawa')
    for nm in('STOI','KUC','KUC2'):
        po=globals()[nm]
        for k in('Tops','Bottoms'):
            x=D[k];Q=skin(v,x,po);t=x[5];E=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);l0=np.linalg.norm(x[2][E[:,0]]-x[2][E[:,1]],axis=1);l1=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);k0=l0>.004;z=l1[k0]/l0[k0];print(nm,k,'rozciagniecie krawedzi p99',round(np.percentile(z,99),2),'max',round(z.max(),2),'udzial>1.5',round((z>1.5).mean()*100,2),'%')
