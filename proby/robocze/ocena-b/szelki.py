import sys; sys.dont_write_bytecode=True
W='/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1'
sys.path[:0]=[W+'/mods/pomiar',W+'/mods']
import numpy as np
from scipy.spatial import cKDTree
import pomiary_b as pb, noszenie, scena, geometria as g
from warsztat import Warsztat, polacz, PLIKI
w=Warsztat(('m','c','h'))
for kto,war in (('c','dziecko'),('m','dorosly'),('h','dorosly')):
    par=polacz.rzecz('plecak-szkolny',war)
    m,_,G,_,_=w.buduj('plecak-szkolny',None,kto,0,par=par)
    M=noszenie.Miernik(scena.Scena(w.ubrana('plecak-szkolny',None,kto,par=par)),m,G); s=M.s
    f=pb.klatki('przechodnie.json')[PLIKI[kto]]
    for kl in ('stanie','chod','bieg','kucanie'):
        res=[]
        for x in f[kl][::9]:
            p=s.poza(x)[0]
            b,_,_=g.gestosc(p,s.t[M.cialo],.006)
            t=cKDTree(b)
            for n in [i for i in M.id if i.startswith('szelka')]:
                q=p[np.unique(s.t[s.cz==M.id.index(n)])] if len(s.cz)==len(s.t) else p[s.cz==M.id.index(n)]
                d=t.query(q)[0]*1e3
                res.append((np.median(d),np.percentile(d,90),d.max()))
        print(kto,kl,'mediana %.0f p90 %.0f max %.0f mm'%tuple(np.max(res,0)))
        k=M.ruch({kl:f[kl]},5)[kl]; print('   ',k)
