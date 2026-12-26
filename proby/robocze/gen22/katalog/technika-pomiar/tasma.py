"""Płaskie cięgno przez łokieć bez kości pomocniczej: końce o wadze 1 (ramię, przedramię). Porównanie z rurką."""
import numpy as np
RP,F0,K=.034,np.radians(140),np.array([-.112,.037]); p=RP*np.array([np.cos(F0),np.sin(F0)])
def rot(t): c,s=np.cos(-np.radians(t)),np.sin(-np.radians(t)); return np.array([[c,-s],[s,c]])
r=.0042; ax=(p-K)/np.linalg.norm(p-K); n=np.array([-ax[1],ax[0]])
for t in (0,60,90,110,125,150):
    q=rot(t)@p; d=(q-K)/np.linalg.norm(q-K); m=np.array([-d[1],d[0]])
    kon=rot(t)@(p+n*r)-q   # brzeg rurki na końcu przy sworzniu
    print(t,'st.: długość %.1f mm, grubość rurki przy sworzniu %.0f%% (taśma: szerokość wzdłuż osi stawu 100%%), odległość cięgna od osi łokcia %.1f mm'%(np.linalg.norm(q-K)*1000,100*abs(kon@m)/r,1000*abs(q[0]*d[1]-q[1]*d[0])))
