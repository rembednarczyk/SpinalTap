import sys,numpy as np
from PIL import Image
a,b,o=[*sys.argv[1:4]]; A,B=[np.asarray(Image.open(p).convert('RGB')).astype(int) for p in (a,b)]
D=B-A; print('średnia zmiana RGB w kratkach 8x9 (max kanał)'); H,W,_=D.shape
for y in range(9): print(' '.join('%4d'%D[y*H//9:(y+1)*H//9,x*W//8:(x+1)*W//8].mean((0,1)).max() for x in range(8)))
Image.fromarray(np.clip(D*4+60,0,255).astype(np.uint8)).save(o)
