import importlib.util,glob,sys
import numpy as np
from PIL import Image
sp=importlib.util.spec_from_file_location('w','r6-rabek.py'); w=importlib.util.module_from_spec(sp); sp.loader.exec_module(w)
for d in sys.argv[1:]:
    ins=[];out=0
    for p in sorted(x[:-4] for x in glob.glob(d+'/*.jpg')):
        i,o=w.one(p); a=np.asarray(Image.open(p+'.a.png').convert('RGB')).astype(int); G=(a[...,1]>150)&(a[...,0]<90)&(a[...,2]<90); S=(a[...,0]>90)&(a[...,1]<60)&(a[...,2]<60)
        c=np.where(G[230:330].sum(0)>12)[0]
        for q in o:
            if not(.58<=q[6]<.62 and q[4]<=8): continue
            x0,x1,y=q[1],q[1]+q[3],q[2]; dl=S[max(y-14,0):y+18,max(x0-9,0):x1+9].sum()
            if dl>=6: out+=1
            else: ins.append((i,q[:5]))
    print(d,'przy dloni',out,'inne',ins[:14],len(ins))
