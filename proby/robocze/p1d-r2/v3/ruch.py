import sys; sys.path.insert(0,'.')
import numpy as np
from an import load
for s in ['marsz','obrot']:
    I=[];O=[];W=[]
    for k in range(3):
        j,i,o=load(f'out/d-{s}{k}'); I.append(i[...,:3].astype(int)); O.append(o[...,:3].astype(int)); W.append(i[...,3]>=252)
    w=W[0]&W[1]&W[2]
    for n,F in (('przed',I),('po',O)):
        d1=np.abs(F[1]-F[0]).max(2);d2=np.abs(F[2]-F[1]).max(2); back=np.abs(F[2]-F[0]).max(2)
        print(s,n,'zmiana>12 %.2f%% %.2f%%'%(100*(d1[w]>12).mean(),100*(d2[w]>12).mean()),'miga %.3f%%'%(100*((d1>12)&(d2>12)&(back<=6)&w).sum()/w.sum()),'śr. zmiana %.3f'%d1[w].mean())
