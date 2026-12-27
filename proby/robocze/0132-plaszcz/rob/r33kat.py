# r33kat.py clip:frame NAME.. : along the crease from the side: what meets (coat/trousers), height at rest under the belt, angle of the normals
import sys; from r33tusz import *
c,i=sys.argv[1].split(':')
for f in sys.argv[2:]:
    b,q,F,on,N,e=ink(f,c,int(i)); lay=np.full(F.shape,'',dtype=object); lay[on]=b.layer[F[on]]; belt=json.load(open(wz.O+f+'.json'))['pasek_m']
    h=np.full(F.shape,np.nan); h[on]=b.p[b.t[F[on]]][:,:,1].mean(1)-belt; y0=280 if 'kuro' in f else 350; print(f)
    for x in range(100,240,8):
        o=[]
        for y in range(y0,y0+50):
            if lay[y,x]=='plaszcz' and on[y+1,x] and h[y,x]>-.005 and (h[y+1,x]<-.02): o.append('%d %s h %.0f %s %s kat %.0f'%(y,lay[y+1,x],h[y+1,x]*100,N[y,x].round(2),N[y+1,x].round(2),np.degrees(np.arccos(N[y,x]@N[y+1,x])))); break
        if o: print(x,*o)
