# r32n.py NAME clip frame : the left flap's joints in the hips' frame against the belt (cm up, x, z)
import json,sys; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc
np.set_printoptions(linewidth=220,precision=1,suppress=True)
f,c,i=sys.argv[1],sys.argv[2],int(sys.argv[3]); S=sys.argv[4] if len(sys.argv)>4 else 'L'
b=gc.Ubrany(wz.O+f+'.vrm'); q=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))[c][i]; belt=json.load(open(wz.O+f+'.json'))['pasek_m']
hip=np.array(q['J_Bip_C_Hips']).reshape(4,4); m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@hip)
for r in range(4):
    print('rzad',r,[tuple(((np.array(q[f'J_Sheet_plaszcz_{S}_{k}_{r}']).reshape(4,4)[3]@m)[:3]*100-[0,belt*100,0]).round(1).tolist()) for k in range(5)])
x,fl=b.posed(q); X=np.column_stack([x*[1,1,fl],np.ones(len(x))])@m[:,:3]
own=np.unique(b.t[(b.layer=='plaszcz')&np.isin(b.piece,('przod_'+S,'plecy_'+S))]); own=own[(b.p[own,1]<belt+.001)]
h=b.p[own,1]; 
for y in np.unique(h.round(3))[::-1][:6]:
    k=own[np.abs(h-y)<.0006]; k=k[np.argsort(b.p[k,2])]; print('y %.1f'%((y-belt)*100),[tuple((X[j]*100-[0,belt*100,0]).round(1).tolist()) for j in k][:7])
tr=np.unique(b.t[b.layer=='spodnie']); tr=tr[(X[tr,0]*(-1 if S=='L' else 1)>0.03)]
for z0 in (-.10,-.14,-.18,-.22): 
    k=tr[np.abs(X[tr,2]-z0)<.025]; print('udo z',z0,[(x0,round((X[k[np.abs(np.abs(X[k,0])-x0)<.02],1].max()-belt)*100,1)) for x0 in (.06,.09,.12,.15,.18) if (np.abs(np.abs(X[k,0])-x0)<.02).any()])
