# mori.py <v>: wycinki i czerń na styku włosy-skóra Moriego
from PIL import Image
import numpy as np, os, sys
sys.path.insert(0,'.')
from miara4 import glowa,skup
from scipy import ndimage as nd
v=sys.argv[1]; A=Image.new('RGB',(1200,500))
for i,(n,c) in enumerate((('m-0',(440,130,840,330)),('m-l',(440,130,840,330)),('m-p',(540,130,940,330)),('m-0',(500,330,800,480)),('m-p',(540,330,840,480)),('g-mori-30',(560,290,720,370)))):
    p=f'r4/{v}/cien-{n}.png'
    if os.path.exists(p): A.paste(Image.open(p).convert('RGB').crop(c).resize((400,c[3]-c[1]) if c[2]-c[0]==400 else (400,round(400*(c[3]-c[1])/(c[2]-c[0]))),Image.LANCZOS),((i%3)*400,(i//3)*220))
A.save(f'r4/mori-{v}.jpg',quality=88)
for n in ('m-0','m-l','m-p'):
    p=f'r4/{v}/cien-{n}.png'
    if not os.path.exists(p): continue
    K,us,m=glowa(p); R=np.array(Image.open(p).convert('RGB')).astype(int); r=int(.015*m['mpx']); h=K==3; s=K==1
    pas=nd.binary_dilation(h,iterations=r)&nd.binary_dilation(s,iterations=r)&(K>0)&(K!=5)&~nd.binary_dilation((K==0)|(K==5),iterations=8)
    B=(R.sum(2)<60)&pas; print(v,n,'czern na styku',int(B.sum()),skup(B)[:4])
