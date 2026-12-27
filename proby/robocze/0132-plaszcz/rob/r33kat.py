import sys; sys.argv=['x']+sys.argv[1:]
from r33tusz import *
for f in ('kuro40','ume40'):
    b,q,F,on,N,e=ink(f,'kucanie',70); coat=np.zeros(F.shape,bool); coat[on]=b.layer[F[on]]=='plaszcz'; belt=json.load(open(wz.O+f+'.json'))['pasek_m']
    h=np.full(F.shape,np.nan); h[on]=b.p[b.t[F[on]]][:,:,1].mean(1)-belt; y0=280 if 'kuro' in f else 350
    print(f)
    for x in range(100,170,8):
        ys=[y for y in range(y0,y0+50) if coat[y,x] and coat[y+1,x] and 1-(N[y,x]@N[y+1,x])>.2]
        for y in ys: print(x,y,'h %.3f %.3f'%(h[y,x],h[y+1,x]),N[y,x].round(2),N[y+1,x].round(2),'kat %.0f'%np.degrees(np.arccos(N[y,x]@N[y+1,x])))
    # weights of the first rows
