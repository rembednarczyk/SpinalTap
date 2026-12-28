import re
src=open('noga.py').read().split('P=Pool')[0]; exec(src)
def leg(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int); r=(a[...,0]>150)&(a[...,1]<90)&(a[...,2]<90); return r
for k,u in (('sachiko','chod-tyl'),('ume','chod-bok'),('ume','sprint-tyl'),('kiku','chod-tyl'),('sachiko','bieg-tyl')):
    D=R+(f'm5/dzis/{k}/{u}' if os.path.isdir(R+f'm5/dzis/{k}/{u}') else f'm1/dzis/{k}/{u}')
    for A,B in zip(sorted(glob.glob(R+f'm6/po/{k}/{u}/*.a.png')),sorted(glob.glob(D+'/*.a.png'))):
        x,y=f(A),f(B)
        if x and not y:
            a,b=leg(A),leg(B); s=slice(330,470); print(k,u,A[-10:-6],x,'skora w wierszach 330-470 teraz',a[s].sum(),'dzis',b[s].sum(),'tylko teraz',(a&~nd.binary_dilation(b,np.ones((3,3))))[s].sum())
