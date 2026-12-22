import numpy as np;from PIL import Image;from scipy import ndimage as nd
# nogi: dolne 50% kadru; piksele jaśniejsze niż mediana nogawki o >10, na czarnej nogawce
P=dict(Kaito=(0,1),Mori=(2,3),Genzo=(4,5),Kurosawa=(6,7))
A={w:np.asarray(Image.open(f'gra/wyniki/{w}/obsn.png').convert('RGB')).astype(int) for w in('ok','ok_stara','ok_lata')}
h,W=A['ok'].shape[:2];c=W//8
for n,ks in P.items():
  for k in ks:
    out=[]
    for w,a in A.items():
        q=a[int(h*.5):int(h*.95),k*c:(k+1)*c].sum(2)/3;leg=nd.binary_opening(nd.binary_closing(q<22,iterations=2),iterations=3);leg=nd.binary_dilation(leg,iterations=1)
        kr=leg&~nd.binary_erosion(leg,iterations=6);out.append((int((kr&(q>26)).sum()),int(kr.sum())))
    print(n,k,out)
