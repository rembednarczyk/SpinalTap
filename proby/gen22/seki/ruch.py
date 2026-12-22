"""Test: czy wlosy ida za kosciami. Obrot stawow wlosow o stopnie na staw (kumulacja w dol lancucha), skinning liczony recznie."""
import sys,os;H=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[H]
import lib,shutil
from ark import *
from vrmio import V
def pose(n,deg):
    v=V(SRC if n=='dzis' else H+n+'.vrm');J,A=v.J,v.A;N=J['nodes'];sb=J['extensions']['VRM']['secondaryAnimation'];roots=[b for x in sb['boneGroups'] for b in x['bones'] if 'air' in N[b]['name']]
    M={}
    def walk(i,m):
        c=v.wpos(i);r=np.radians(deg);R=np.array([[1,0,0],[0,np.cos(r),-np.sin(r)],[0,np.sin(r),np.cos(r)]]);L=np.eye(4);L[:3,:3]=R;L[:3,3]=c-R@c;m=m@L;M[i]=m
        for k in N[i].get('children',[]): walk(k,m)
    for b in roots: walk(b,np.eye(4))
    done=set();mv=[]
    for node in N:
        if 'mesh' not in node or 'skin' not in node: continue
        jo=J['skins'][node['skin']]['joints'];mats=np.array([M.get(j,np.eye(4)) for j in jo])
        for q in J['meshes'][node['mesh']]['primitives']:
            a=q['attributes']
            if 'HAIR' not in J['materials'][q['material']]['name'].upper() or a['POSITION'] in done: continue
            done.add(a['POSITION']);P=A[a['POSITION']].astype(float);w=A[a['WEIGHTS_0']].astype(float);w/=np.maximum(w.sum(1,keepdims=True),1e-9);X=(mats[A[a['JOINTS_0']].astype(int)]*w[...,None,None]).sum(1);Q=np.einsum('nij,nj->ni',X[:,:3,:3],P)+X[:,:3,3]
            u=np.arange(len(P));d=np.linalg.norm(Q-P,axis=1)[u];f=(P[u,2]<-.05)&(np.abs(P[u,0])<.08)&(P[u,1]<1.5);mv+=[d[f]];A[a['POSITION']]=Q.astype(np.float32)
    v.A=A;v.save(H+'_ruch.vrm');m=np.concatenate(mv);print(n,'najwiekszy ruch grzywki cm',round(m.max()*100,2),'mediana',round(np.median(m)*100,2))
if __name__=='__main__':
    I=[];L=[]
    for n in('dzis','v2','v3'):
        for d,l in((0,'spoczynek'),(7,'stawy włosów +7° każdy'),(-7,'stawy włosów −7° każdy')):
            pose(n,d);ps=parts(H+'_ruch.vrm',None,over={} if n=='dzis' else pickle.load(open(f'{n}.pkl','rb')));I.append(render(ps,60,size=420,ss=2,target=(0,YC[n],-.01)));L.append(f'{n}: {l}')
    sheet(I,3,H+'arkusz_ruch_wlosow.png',L);os.remove(H+'_ruch.vrm')
