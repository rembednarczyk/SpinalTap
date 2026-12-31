"""Podgląd: python3 podglad.py <plik.png> <wzór>... na tynku."""
import sys, importlib
from farba import *
def tynk(h,w,z=3,b=("#6f625c")):
    k=barwa(b)*(1+.16*(szum((h,w),90,z,4)-.5)+.10*(szum((h,w),2.5,z+1,2)-.5))[...,None]
    return k.astype(np.float32)
if __name__=="__main__":
    W={}
    for m in ("duze","wrzuty","tagi","szablony","murale"):
        try: W.update(importlib.import_module(m).WZORY)
        except ModuleNotFoundError as e:
            if e.name!=m: raise
    obr=[]
    for n in sys.argv[2:] or W:
        r=W[n](); o=r.oddaj() if hasattr(r,"oddaj") else r
        t=tynk(o.shape[0]+24,o.shape[1]+24,len(obr)); a=o[...,3:]
        t[12:-12,12:-12]=o[...,:3]*a+t[12:-12,12:-12]*(1-a); obr.append(t)
    # półki
    sz=max(1050,max(o.shape[1] for o in obr)); y=x=hh=0; miej=[]
    for o in obr:
        if x+o.shape[1]>sz: y+=hh; x=hh=0
        miej.append((y,x)); x+=o.shape[1]; hh=max(hh,o.shape[0])
    P=np.zeros((y+hh,sz,3),np.float32)+.2
    for o,(a,b) in zip(obr,miej): P[a:a+o.shape[0],b:b+o.shape[1]]=o
    Image.fromarray((np.clip(P,0,1)*255).astype(np.uint8)).save(sys.argv[1])
