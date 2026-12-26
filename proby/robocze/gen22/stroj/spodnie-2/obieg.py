import sys,time;t=time.time()
from zloz import *;i=sys.argv[1];import kroj_po,wok;p,k=wok.buduj();print('bryły',round(time.time()-t,1));kroj_po.dokoncz(p);print('wagi',round(time.time()-t,1));zloz('ok',p,k);print('plik',round(time.time()-t,1))
if len(sys.argv)>2: zloz('ok_doc',p,k,docelowy=True)

import wiek,shutil
for n in ('ok','ok_doc')[:1+(len(sys.argv)>2)]: wiek.skala(H+n+'.vrm',H+n+'.vrm')
