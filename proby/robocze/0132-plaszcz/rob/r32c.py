import json,sys,struct; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc
np.set_printoptions(precision=1,suppress=True)
for f in sys.argv[1:]:
    raw=open(f+'.vrm','rb').read(); n=struct.unpack('<I',raw[12:16])[0]; S=json.loads(raw[20:20+n])['extras']['sheets'][0]
    b=gc.Ubrany(wz.O+f+'.vrm'); belt=json.load(open(wz.O+f+'.json'))['pasek_m']; q=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))['kucanie'][70]
    L=next(l for l in S['legs'] if l['bone']=='J_Bip_L_UpperLeg'); k=b.names.index(L['bone']); M=np.array(q[L['bone']]).reshape(4,4); hip=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(q['J_Bip_C_Hips']).reshape(4,4))
    x,fl=b.posed(q); X=np.column_stack([x*[1,1,fl],np.ones(len(x))])@hip[:,:3]; tr=X[np.unique(b.t[b.layer=='spodnie'])]; tr=tr[tr[:,0]<-.03]
    # bone rest rotation is the unit: at is in the bone's frame
    e=[(np.append(L['bent'][s],1)@M@hip)[:3]*100-[0,belt*100,0] for s in ('from','to')]
    print(f,'bent',L['bent'],'room',S['room']); print(' konce',e)
    for t in (0,.15,.3,.45,.6):
        c=e[0]+(e[1]-e[0])*t; r=(L['bent']['radius'][0]+(L['bent']['radius'][1]-L['bent']['radius'][0])*t+S['room'])*100
        near=tr[np.abs(tr[:,2]*100-c[2])<2.5]; near=near[np.abs(near[:,0]*100-c[0])<12]
        print('  t %.2f os (%.1f, %.1f, %.1f) r %.1f gora %.1f bok %.1f | spodnie gora %.1f bok %.1f'%(t,*c,r,c[1]+r,c[0]-r,(near[:,1].max()-belt)*100 if len(near) else 0,near[:,0].min()*100 if len(near) else 0))
