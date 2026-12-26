import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4'); from szyb import *
import time; B=Baza(); Baza.znak=int(sys.argv[1]); t=time.time()
for n in ('b0','T1','T2','T3','T4','L3'): 
    o=B.licz(n,'1',['chod','bieg','kucanie','zwrot']); print(n,round(time.time()-t,1),pokaz(o)); t=time.time()
