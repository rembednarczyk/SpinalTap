import glob,os,json,numpy as np
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
R='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'; E8=np.ones((3,3)); BG=np.array([50,55,74])
def f(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int)
    b=(abs(a-BG).max(2)<=5); K=a.max(2)<40; S=(a[...,0]>150)&(a[...,1]<90)
    sil=nd.binary_opening(~b,E8); lab,n=nd.label(sil); s=lab==1+np.argmax(nd.sum(sil,lab,range(1,n+1))); ys=np.where(s.any(1))[0]; y0=ys.min();h=ys.max()-y0
    lab,n=nd.label(b); o=0
    for i,q in enumerate(nd.find_objects(lab),1):
        q=(slice(max(q[0].start-2,0),q[0].stop+2),slice(max(q[1].start-2,0),q[1].stop+2)); z=lab[q]==i; c=int(z.sum())
        if c<3 or c>3000 or q[0].start<y0+.4*h: continue
        r=nd.binary_dilation(z,E8,iterations=2)&~z
        if K[q][r].mean()>.93: o=max(o,c)
    return o
if __name__=='__main__':
    P=Pool(2)
    for k in ['sachiko','ume','kiku','setsuko']:
        for u in sorted(os.listdir(R+f'm6/po/{k}')):
            D=R+(f'm5/dzis/{k}/{u}' if os.path.isdir(R+f'm5/dzis/{k}/{u}') else f'm1/dzis/{k}/{u}')
            A=P.map(f,sorted(glob.glob(R+f'm6/po/{k}/{u}/*.a.png'))); B=P.map(f,sorted(glob.glob(D+'/*.a.png')))
            na,nb=sum(x>0 for x in A),sum(x>0 for x in B)
            if na or nb: print(k,u,len(A),'dziura teraz',na,max(A),[i for i,x in enumerate(A) if x][:8],'dzis',nb,max(B),flush=True)
