import sys,glob
from PIL import Image
import numpy as np
def L(p): return np.asarray(Image.open(p).convert('RGB')).astype(int)
def d(a,b):
    x=np.abs(L(a)-L(b)).max(axis=2); return int((x>0).sum()),int((x>16).sum()),int((x>51).sum()),int(x.max())
g=sys.argv[1]
for n in sys.argv[2].split(','):
    f=lambda t,i:f'{t}-{n}-{g}-{i}.png'
    print(n,'main1/main2',d(f('main',1),f('main',2)),'po1/po2',d(f('po',1),f('po',2)),'main1/po1',d(f('main',1),f('po',1)),'main2/po2',d(f('main',2),f('po',2)))
