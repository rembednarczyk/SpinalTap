# r32h.py NAME clip frame: rows under the belt, every wool point: place in the hips' frame, height over belt (cm), by z
import json,sys; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc
f,c,i=sys.argv[1],sys.argv[2],int(sys.argv[3])
b=gc.Ubrany(wz.O+f+'.vrm'); q=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))[c][i]; belt=json.load(open(wz.O+f+'.json'))['pasek_m']
hip=np.array(q['J_Bip_C_Hips']).reshape(4,4); m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@hip); x,fl=b.posed(q); X=np.column_stack([x*[1,1,fl],np.ones(len(x))])@m[:,:3]
own=np.unique(b.t[(b.layer=='plaszcz')&np.isin(b.piece,('przod_L','plecy_L'))]); own=own[(b.p[own,1]<belt+.001)]
h=b.p[own,1]
for y in np.unique(h.round(3))[::-1][:6]:
    k=own[np.abs(h-y)<.0006]; k=k[np.argsort(b.p[k,2])]; k=k[b.p[k,2]<.08]; print('%.1f'%((y-belt)*100),' '.join('%.1f/%.1f/%.1f'%(X[j,2]*100,-X[j,0]*100,(X[j,1]-belt)*100) for j in k))
