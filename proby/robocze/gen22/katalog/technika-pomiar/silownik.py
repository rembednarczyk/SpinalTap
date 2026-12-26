"""Siłownik łokcia bez kości pomocniczych: cylinder sztywno na ramieniu, tłoczysko = graniastosłup między pierścieniem w dnie cylindra (waga 1 ramię)
i pierścieniem na sworzniu (waga 1 przedramię). Szukamy kotwy i dźwigni, przy których kierunek kotwa-sworzeń prawie się nie zmienia. Zgięcie = obrót o -t."""
import numpy as np, itertools
def tor(kx,ky,rp,f0,ts):
    a=np.radians(f0-ts); q=np.stack([rp*np.cos(a),rp*np.sin(a)],1); d=q-[kx,ky]; L=np.hypot(*d.T); kat=np.unwrap(np.arctan2(d[:,1],d[:,0])); u=d/L[:,None]; os_=np.abs(kx*u[:,1]-ky*u[:,0]); return L,np.degrees(kat),os_
def opis(kx,ky,rp,f0,tm):
    ts=np.arange(0,tm+1,5.); L,k,o=tor(kx,ky,rp,f0,ts); hc=L.min()-.012; sr=(k.max()+k.min())/2
    return 'kotwa (%.0f,%.0f) dźwignia %.0f mm kąt %.0f | 0-%d st.: długość %.0f..%.0f mm, odchyłka kierunku ±%.1f st., rozjazd u wylotu cylindra %.1f mm, najbliżej osi %.0f mm'%(kx*1e3,ky*1e3,rp*1e3,f0,tm,L.min()*1e3,L.max()*1e3,(k.max()-k.min())/2,hc*1e3*np.sin(np.radians((k.max()-k.min())/2)),o.min()*1e3)
for tm in (90,120,150):
    print(opis(-.112,.037,.034,140,tm)); best=[]
    for kx,ky,rp,f0 in itertools.product(np.arange(-.15,-.079,.01),np.arange(.02,.0451,.005),np.arange(.018,.0361,.003),np.arange(60,200,5)):
        L,k,o=tor(kx,ky,rp,f0,np.arange(0,tm+1,5.))
        if L.max()-L.min()<.030 or o.min()<.012 or L.min()<.06: continue
        best.append(((L.min()-.012)*np.sin(np.radians((k.max()-k.min())/2)),kx,ky,rp,f0))
    best.sort(); print('  najlepsze:',*(opis(*b[1:],tm) for b in best[:2]),sep='\n   ') if best else print('  brak rozwiązania')
