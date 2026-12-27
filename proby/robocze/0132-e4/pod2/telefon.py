"""telefon.py plik pozy [klip]: skora i ubranie w bryle telefonu (mm) i odleglosci dloni w ukladzie telefonu (70x140x12 mm)"""
import sys,json; sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/mori-cialo/tools/blender/characters']
import numpy as np
from glb import Glb
import bodymeasure as bm
g=Glb(sys.argv[1]); sk=g.json['skins'][bm.BODY]; names=[g.json['nodes'][j]['name'] for j in sk['joints']]; binds=g.array(sk['inverseBindMatrices']).reshape(-1,4,4).astype(float)
b=bm.Cialo(g); d=json.load(open(sys.argv[2]))[sys.argv[1]]
q=g.json['meshes'][bm.BODY]['primitives']
P=[];N=[];T=[]
i=next(x for x in q if 'Body_00' in g.json['materials'][x['material']]['name']); a=i['attributes']; p=g.array(a['POSITION']).astype(float); j=g.array(a['JOINTS_0']).astype(int); w=g.array(a['WEIGHTS_0']).astype(float); t=g.array(i['indices']).reshape(-1,3).astype(int)
R=t[(p[t][:,:,0]>b.joints['J_Bip_R_Hand'][0]-.05).all(1)]
# gesto probkowane trojkaty
bar=np.array([[x,y,1-x-y] for x in np.linspace(0,1,9) for y in np.linspace(0,1-x,max(1,round(9*(1-x))))])
def look(fr):
    M=np.stack([B@np.array(fr[n]).reshape(4,4) if n in fr else np.zeros((4,4)) for n,B in zip(names,binds)])
    q=np.einsum('ij,ijk->ik',w,np.einsum('ik,ijkl->ijl',np.column_stack([p,np.ones(len(p))]),M[j]))[:,:3]
    ph=np.array(fr['PHONE']).reshape(4,4); L=np.column_stack([q,np.ones(len(q))])@np.linalg.inv(ph); return L[:,:3]*1000
if __name__=='__main__':
    for c in ('telefon','telefon20s'):
        worst=[]
        for k,fr in enumerate(d[c]):
            l=look(fr); s=np.einsum('bk,tkc->tbc',bar,l[R]).reshape(-1,3); o=np.repeat(R[:,0],len(bar))
            inside=(np.abs(s)<[35,70,6]).all(1); dep=np.where(inside,(np.array([35,70,6])-np.abs(s)).min(1),0); m=dep.argmax()
            # przebicie na strone ekranu: punkty wystajace przez obie strony
            col=(np.abs(s[:,:2])<[35,70]).all(1)
            near=s[col&(np.abs(s[:,2])<40)]
            worst.append((dep.max(),names[j[o[m]][w[o[m]].argmax()]] if dep.max()>0 else '-',s[m].round(0).tolist(),(near[:,2].min().round(1),near[:,2].max().round(1)) if len(near) else None))
        worst.sort(key=lambda x:-x[0]); print(c,'klatek w telefonie',sum(x[0]>0 for x in worst),'z',len(worst)); [print('  ',x) for x in worst[:3]]
