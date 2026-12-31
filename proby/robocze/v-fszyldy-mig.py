import sys,glob,numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/v-fszyldy-r/'
for k in sys.argv[1:]:
    fs=sorted(glob.glob(S+k+'/*.png')); A=np.stack([np.asarray(Image.open(f).convert('RGB'),float) for f in fs]) @ [.2126,.7152,.0722]
    h,w=A.shape[1]//8*8,A.shape[2]//8*8
    B=A[:,:h,:w].reshape(len(A),h//8,8,w//8,8).mean((2,4))
    d=np.abs(B[2:]-2*B[1:-1]+B[:-2]).mean(0)   # błysk bloku 8x8
    m=B.mean(0)
    print(k,len(fs),'cały: błysk/jasność %.4f'%(d.sum()/m.sum()),'najgorsze bloki:')
    r=d/(m+8); idx=np.dstack(np.unravel_index(np.argsort(-r.ravel())[:12],r.shape))[0]
    print('   ',[(int(x)*8,int(y)*8,round(float(r[y,x]),2),round(float(m[y,x]))) for y,x in idx])
    np.save(S+k+'.npy',np.stack([d,m]))
