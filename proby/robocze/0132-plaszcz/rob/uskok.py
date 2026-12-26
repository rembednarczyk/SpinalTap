import sys,json
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob')
import wz,numpy as np,garmentcheck as gc
f=sys.argv[1]; b=gc.Ubrany(wz.O+f+'.vrm'); belt=json.load(open(wz.O+f+'.json'))['pasek_m']; P=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))
c=(b.layer=='plaszcz')&np.isin(b.piece,('przod_L','plecy_L','przod_R','plecy_R')); v=np.unique(b.t[c]); q=b.p[v]
for clip,i in (('stanie',40),('chód',20)):
    fr=P[clip][i]; p,fl=b.posed(fr); m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(fr['J_Bip_C_Hips']).reshape(4,4)); h=(np.column_stack([p[v]*[1,1,fl],np.ones(len(v))])@m[:,:3])
    print(f,clip,'przesuniecie wzgledem kroju na zewnatrz (cm) wg poziomu pod paskiem: przod/bok/tyl')
    r=np.linalg.norm(q[:,[0,2]],axis=1); out=(np.linalg.norm(h[:,[0,2]],axis=1)-r)*100; a=np.degrees(np.arctan2(np.abs(q[:,0]),q[:,2]))
    for lo,hi in ((.05,.12),(0,.05),(-.02,.001),(-.06,-.02),(-.1,-.06),(-.15,-.1),(-.25,-.15),(-.5,-.25)):
        k=(q[:,1]-belt>=lo)&(q[:,1]-belt<hi); print('  %+.2f..%+.2f'%(lo,hi),*['%5.1f'%np.median(out[k&s]) if (k&s).any() else '  -' for s in ((a>120),(a>60)&(a<=120),(a<=60))])
who='kuro' if f.startswith('kuro') else 'ume'; W=sys.argv[2] if len(sys.argv)>2 else 'wzor8'
sys.path.insert(0,wz.G)
for clip,i in (('stanie',40),('chód',20)):
    z=np.load(f'{wz.O}{W}-{who}/{clip}.npz'); fr=P[clip][i]; m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(fr['J_Bip_C_Hips']).reshape(4,4)); fl=b.posed(fr)[1]
    # both at the side: the outermost place at levels under the belt, in the hips' frame
    def prof(p):
        h=(np.column_stack([p*[1,1,fl],np.ones(len(p))])@m[:,:3]); return [round(float(np.ptp(h[np.abs(h[:,1]-belt-d)<.013,0]))*50,1) if (np.abs(h[:,1]-belt-d)<.013).sum()>3 else None for d in (.04,.01,-.02,-.04,-.06,-.08,-.1,-.13,-.16,-.2,-.25,-.3,-.4)]
    print(f,clip,'polszerokosc na poziomach pod paskiem: silnik',prof(b.posed(fr)[0][v]),'wzor',prof(z['p'][i].astype(float)))
