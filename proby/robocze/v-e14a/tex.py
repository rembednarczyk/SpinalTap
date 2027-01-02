import numpy as np, io, sys
sys.argv=['x']; src=open('cmp.py').read().split("for A,B in")[0]; exec(src)
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS=None
a,ab=load('old.vrm'); b,bb=load('new.vrm')
def arr(g,bn,i,typ,nc,dt):
    c,t,n,d=acc(g,bn,i); return np.frombuffer(d,{5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[c]).reshape(n,nc)
for mi,im in ((0,0),(4,4)):
    A=np.asarray(Image.open(io.BytesIO(img(a,ab,im))).convert('RGBA')).astype(float); B=np.asarray(Image.open(io.BytesIO(img(b,bb,im))).convert('RGBA')).astype(float)
    H,W=A.shape[:2]; d=np.abs(A-B).max(2)>0; ys,xs=np.nonzero(d)
    print(a['materials'][mi]['name'],A.shape,'zmienione px',d.sum(),'bbox',xs.min(),xs.max(),ys.min(),ys.max())
    mask=Image.new('L',(W,H)); D=ImageDraw.Draw(mask); newm=Image.new('L',(W,H)); D2=ImageDraw.Draw(newm)
    for g,bn,dr,ms in ((a,ab,D,a['meshes']),(b,bb,D2,b['meshes'][-1:])):
      for m in ms:
        for p in m['primitives']:
            if p['material']!=mi: continue
            uv=arr(g,bn,p['attributes']['TEXCOORD_0'],0,2,0); t=arr(g,bn,p['indices'],0,1,0).reshape(-1,3)
            print('  uv',m['name'],uv.min(0),uv.max(0))
            for q in uv[t]*[W,H]: dr.polygon([tuple(x) for x in q],fill=255,outline=255)
    M=np.asarray(mask)>0; N=np.asarray(newm)>0
    print('  rysowane dzis px',M.sum(),'zmienione w rysowanych',(d&M).sum())
    from scipy.ndimage import distance_transform_edt, binary_dilation
    print('  odległość min zmiany od rysowanego',distance_transform_edt(~M)[d].min(), ' nowa siatka poza zmienionym/rysowanym',(N&~d&~M).sum())
    L=0
    a2,b2,m2=A,B,M
    while min(a2.shape[:2])>2:
        L+=1; h,w=a2.shape[0]//2*2,a2.shape[1]//2*2
        f=lambda v:(v[:h:2,:w:2]+v[1:h:2,:w:2]+v[:h:2,1:w:2]+v[1:h:2,1:w:2])/4
        a2,b2=f(a2),f(b2); m2=f(m2.astype(float))>0
        mm=binary_dilation(m2,np.ones((3,3)))
        df=np.abs(a2-b2).max(2); print('   mip',L,a2.shape[:2],'max różnica w rysowanych+1',round(df[mm].max(),2) if mm.any() else None)
