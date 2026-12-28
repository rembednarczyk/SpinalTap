import sys; sys.path[:0]=['/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/mods','/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/mods/pomiar']
import numpy as np, warsztat, polacz
from scipy.spatial import cKDTree
from dyst import samp
w=warsztat.Warsztat(('m','k'))
for karta in warsztat.KARTY:
 for kto in 'mk':
  for p in polacz.POZIOMY:
    m,c,G,b,par=w.buduj(karta,p,kto); T=m['T'];P=np.asarray(m['P'],float);fc=m['cz'][T[:,0]]
    S={k:samp(P,T[fc==k],30000) for k in np.unique(fc)}
    n=m['id']
    if karta=='stelaz-plecowy':
      out=[]
      for k in S:
        if n[k].startswith('pas'):
          rest=cKDTree(np.concatenate([S[j] for j in S if j!=k and not n[j].startswith('pas')]))
          x=b.wezly[n[k]]['x']; 
          for nm,e in (('gora',x[0]),('dol',x[-1])):
            e=e*[G.szer if n[k]=='sznur' else 1,1,1]
            # koniec: probki czesci w promieniu 8 mm wzdluz od konca
            s=S[k]; near=s[np.linalg.norm(s-e,axis=1)<.02]
            d=rest.query(near)[0].min()*1000 if len(near) else -1
            out.append((n[k],nm,round(float(d),1)))
      # pas-ubranie
      t=cKDTree(samp(G.tulow.reshape(-1,3),np.arange(len(G.tulow)*3).reshape(-1,3),200000))
      for k in S:
        if n[k].startswith('pas'):
          x=b.wezly[n[k]]['x']; d=t.query(x)[0]*1000; out.append((n[k],'srodek nad ubraniem mm',np.round(d).astype(int).tolist()))
      for k in S:
        if n[k]=='sznur':
          s=S[k]; lad=cKDTree(np.concatenate([S[j] for j in S if j!=k])); d=lad.query(s)[0]*1000; o=np.argsort(s[:,1]); print('   sznur: odstep od reszty wg wysokosci', [(round(float(s[q,1].mean()),2), round(float(s[q,2].mean()),2), round(float(np.median(d[q])))) for q in np.array_split(o,14)])
      print(kto,p,'szer',round(G.szer,3)); [print('   ',o) for o in out]
    # czesci bez styku z zadna inna
    for k in S:
      if len(S)>1:
        d=cKDTree(np.concatenate([S[j] for j in S if j!=k])).query(S[k])[0].min()*1000
        if d>2: print('  BEZ STYKU',karta,kto,p,n[k],round(d,1))
