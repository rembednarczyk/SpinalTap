import sys,glob
from PIL import Image, ImageDraw; import numpy as np
N='/tmp/claude-0/s/999399459739/scratchpad/neony-koszt/'
def f(r,n): g=glob.glob(f'{N}{r}/**/{n}',recursive=True); return Image.open(g[0]).convert('RGB') if g else None
for q in('high','low'):
    K=['rynek','krakowskie','zdobienia','mega']; W=800; H=269; R=[]
    for k in K:
        a,b,c=f('ci2-cz',f'{q}-{k}-main.png'),f('ci3-cz',f'{q}-{k}-kafle.png'),f('ci3-cz',f'{q}-{k}-petla.png')
        if not a or not b: print('brak',q,k); continue
        A,B=[np.asarray(x).astype(int) for x in(a,b)]; d=np.abs(A-B).max(2); print(q,k,A.shape,'main wobec nowego >=4 %.2f%% >=8 %.2f%%'%((d>=4).mean()*100,(d>=8).mean()*100))
        row=Image.new('RGB',(2*W,H+18)); dr=ImageDraw.Draw(row)
        for i,(x,t) in enumerate(((a,'przed'),(b,'po'))): row.paste(x.resize((W,H)),(i*W,18)); dr.text((i*W+4,3),f'{q} {k} {t}',fill='white')
        R.append(np.asarray(row))
    if R: Image.fromarray(np.vstack(R)).save(f'{N}arkusz-{q}.png')
