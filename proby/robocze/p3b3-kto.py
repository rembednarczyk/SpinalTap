import json,sys,numpy as np
from PIL import Image
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3b3/'; n=sys.argv[1]; L=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/p3b3-lamp.json'))
F={'kurt50':360/np.tan(np.radians(20)),'mega':360/np.tan(np.radians(27.5))}
for k in F:
    a=[np.asarray(Image.open(P+f'{n}/{k}-{i}.png').convert('L')).astype(int) for i in range(3)]
    b=a[1];up=b-np.maximum(a[0],a[2])>40;dn=np.minimum(a[0],a[2])-b>40;hi=up|dn
    own=np.full(b.shape,-1.);
    for x,y,z,_,_ in sorted(L[k],key=lambda q:-q[2]):
        w=.19*F[k]/z+1.5;h=.22*F[k]/z+1.5;own[max(0,int(y-h)):int(y+h)+1,max(0,int(x-w)):int(x+w)+1]=z
    N=hi.size/100; print(k,'razem %.3f'%(hi.sum()/N),'poza lampionami %.3f'%(hi[own<0].sum()/N),end=' ')
    for lo,up_ in ((0,10),(10,18),(18,25),(25,35),(35,50),(50,99)):
        s=(own>=lo)&(own<up_); print(f'{lo}-{up_} m: {hi[s].sum()/N:.3f} (ciemne {dn[s].sum()/N:.3f}, pow. {s.sum()/N:.2f})',end=' | ')
    print()
    r=np.stack([np.asarray(Image.open(P+f'{n}/{k}-1.png').convert('L'))//2]*3,2);r[up]=[255,0,0];r[dn]=[0,120,255];Image.fromarray(r.astype('uint8')).save(P+f'z-mig-{k}.png')
