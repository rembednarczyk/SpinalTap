import sys;sys.dont_write_bytecode=True
sys.path[:0]=['..','../../../seki/po']
from pokaz import *
for n in('../wzor/przed','../seki'):
    ps=wczytaj(n+'.vrm',{});print(n)
    P=np.concatenate([p.P[np.unique(p.T)] for p in ps if 'Bott' in p.name]);A=np.concatenate([p.P[np.unique(p.T)] for p in ps if 'Acces' in p.name])
    for y in list(np.arange(.96,.70,-.02))+list(np.arange(.68,.18,-.02)):
        q=P[abs(P[:,1]-y)<.007];l=q[q[:,0]<0]
        if len(l)<4: continue
        o=A[(abs(A[:,1]-y)<.007)&(abs(A[:,0])<.2)];print(f'{y:.2f} bok L {-l[:,0].min()*1000:.0f} bok P {q[:,0].max()*1000:.0f} tył {l[:,2].max()*1000:.0f} przód {l[:,2].min()*1000:.0f}', 'pasek tył %.0f'%(o[:,2].max()*1000) if len(o) else '')
