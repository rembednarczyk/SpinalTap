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
    for n,(x0,y0,x1,y1) in dict(kurtyny=(544,280,776,400),szyldy_pd=(856,200,920,312),szyld_pn=(352,280,392,368),dalsze=(808,288,864,368),ulica=(552,440,1000,640),witryna=(168,370,384,464)).items():
        c=(slice(y0//8,y1//8),slice(x0//8,x1//8)); e=B[(slice(None),)+c].mean((1,2)); print('    %-10s błysk %.3f jasność %.1f skok energii obszaru %.4f'%(n,d[c].sum()/m[c].sum(),m[c].mean(),np.abs(np.diff(e)).max()/e.mean()))
    np.save(S+k+'.npy',np.stack([d,m]))
