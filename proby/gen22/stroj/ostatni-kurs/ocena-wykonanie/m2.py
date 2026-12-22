import sys
sys.path[:0]=['/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ostatni-kurs']
from m1 import *
from scipy.spatial import cKDTree
S=G+'stroj/ostatni-kurs/seki-ostatni-kurs.vrm';m=M(S);J=m.J;par={c:i for i,n in enumerate(J['nodes']) for c in n.get('children',[])}
def wp(i):
    v=np.zeros(3)
    while i is not None: v+=np.array(J['nodes'][i].get('translation',[0,0,0]));i=par.get(i)
    return v
ix={n.get('name'):i for i,n in enumerate(J['nodes'])}
nm_=[J['nodes'][j]['name'] for j in J['skins'][1]['joints']]
print('kości',{k:wp(ix[k]).round(3).tolist() for k in('J_Bip_C_Hips','J_Bip_C_Neck','J_Bip_R_Hand','J_Bip_R_LowerArm')})
for n,nm,q in m.prims():
    if not any(k in nm for k in('Tops','Bottoms','Accessory','Shoes','Body')): continue
    T=m.a(q['indices']).reshape(-1,3);u=np.unique(T);P=m.a(q['attributes']['POSITION'])[u];W=m.a(q['attributes']['WEIGHTS_0'])[u];Q=m.a(q['attributes']['JOINTS_0'])[u]
    names=[J['nodes'][j]['name'] for j in J['skins'][n['skin']]['joints']];s={}
    for a in range(4):
        for j in np.unique(Q[:,a]): s[names[j]]=s.get(names[j],0)+W[Q[:,a]==j,a].sum()
    print(nm[-16:],{k:round(float(v)) for k,v in sorted(s.items(),key=lambda t:-t[1])[:14]})
    # przeciwne nogi
    if 'Bottoms' in nm or 'Shoes' in nm:
        L=np.isin(Q,[names.index(x) for x in names if '_L_' in x]);R=np.isin(Q,[names.index(x) for x in names if '_R_' in x]);wl=(W*L).sum(1);wr=(W*R).sum(1);print('   wierzchołki z wagą przeciwnej nogi >0.2 i |x|>4cm:',((P[:,0]>.04)&(wl>.2)|(P[:,0]<-.04)&(wr>.2)).sum(), 'x>0 dominująca',('L' if wl[P[:,0]>.05].sum()>wr[P[:,0]>.05].sum() else 'R'))
    if 'Shoes' in nm: print('   spód: punkty y<1mm',(P[:,1]<.001).sum(),'min',P[:,1].min(), 'lewy/prawy min',P[P[:,0]<0][:,1].min(),P[P[:,0]>0][:,1].min())
