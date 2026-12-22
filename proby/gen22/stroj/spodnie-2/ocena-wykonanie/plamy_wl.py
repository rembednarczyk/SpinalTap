import numpy as np,sys
from PIL import Image
from scipy import ndimage as nd
# własna miara: skupiska >=3x3 jasnych, chłodnych pikseli w obrębie spodni; okno od pasa do kostek
for f in sys.argv[1:]:
    b=np.asarray(Image.open(f).convert('RGB')).astype(int);r,g,q=b[...,0],b[...,1],b[...,2];sky=np.zeros(r.shape,bool)
    m=(q>=r-4)&(b.mean(-1)>110)&(r<235);H=560
    for k in range(b.shape[0]//H): m[k*H:k*H+215]=False
    sk=nd.binary_dilation((r>g+18)&(r>150)|(b.min(-1)>228),iterations=3);m=nd.binary_opening(m&~sk,np.ones((3,3)))
    l,n=nd.label(m);print(f,int(m.sum()),n,[ (int(c[1]),int(c[0])) for c in nd.center_of_mass(m,l,range(1,min(n,14)+1))])
