# r32k.py NAME.. : crouch from the front (0, 30 deg): how high the flap stands over the raised thigh's outline (cm), and over the belt's level at the hips
import json,sys,os; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc,raster
C=os.environ.get('KLIP','kucanie'); I=[int(a) for a in os.environ.get('I','32,36,40,50,70,95,100').split(',')]
for f in sys.argv[1:]:
    b=gc.Ubrany(wz.O+f+'.vrm'); P=next(iter(json.load(open(wz.O+f+'.poz.json')).values()))[C]; belt=json.load(open(wz.O+f+'.json'))['pasek_m']
    low=(b.layer=='plaszcz')&(b.p[b.t][:,:,1].max(1)<belt+.002)&(b.p[b.t][:,:,0].mean(1)<.0)
    th=(b.layer=='spodnie')&(b.p[b.t][:,:,1].mean(1)>belt-.5)&(b.p[b.t][:,:,0].mean(1)<-.03)
    own=np.unique(b.t[low&np.isin(b.piece,('przod_L','plecy_L'))]); r=[]
    for i in I:
        x,fl=b.posed(P[i]); m=np.linalg.inv(b.binds[b.names.index('J_Bip_C_Hips')]@np.array(P[i]['J_Bip_C_Hips']).reshape(4,4)); up=((np.column_stack([x[own]*[1,1,fl],np.ones(len(own))])@m[:,:3])[:,1]-belt)*100
        h=np.array(P[i]['J_Bip_C_Hips']).reshape(4,4)[3,:3]*[1,1,fl]; s=[]
        for t in (0,30):
            F,_=raster.shot(x,b.t,t,h+[0,.05,0],.25,(400,400),0); F=F[::1]; on=F>=0; isl=np.zeros(F.shape,bool); ist=isl.copy(); isl[on]=low[F[on]]; ist[on]=th[F[on]]; g=0;w=0
            for c in range(400):
                k=np.flatnonzero(ist[:,c])
                if len(k)<8: continue
                top=k[0]; n=0
                while top-1-n>=0 and isl[top-1-n,c]: n+=1
                if n*.125>g: g=n*.125
                w+=n>8
            s.append('%.1f(%d)'%(g,w))
        r.append(f'{i}: {" ".join(s)} pas {up.max():.1f}')
    print(f,' | '.join(r))
