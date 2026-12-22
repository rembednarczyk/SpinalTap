"""obieg.py ok [doc]: buduje kurtkę z węższą talią, głowę 95 %, włosy; doc = także docelowe cieniowanie."""
import sys,time;t=time.time()
from zloz import *;import kroj_po,wok;p,k=wok.buduj();kroj_po.dokoncz(p);print('bryły i wagi',round(time.time()-t,1));zloz('ok',p,k)
if len(sys.argv)>2: zloz('ok_doc',p,k,docelowy=True)
import wiek,wlosy
for n in ('ok','ok_doc')[:1+(len(sys.argv)>2)]: wiek.skala(H+n+'.vrm',H+n+'.vrm');wlosy.zwez(H+n+'.vrm',H+n+'.vrm')
print('gotowe',round(time.time()-t,1))
