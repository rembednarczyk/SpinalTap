import ast, pathlib, json
M=pathlib.Path('/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/plecak-2/mods'); D=pathlib.Path('/home/user/SpinalTap/.claude/worktrees/plecak/tools/blender/garments/plecak')
def czesci(plik):
    t=(M/plik).read_text(); L=t.split('\n'); d={}
    for n in ast.parse(t).body:
        nazwy=[n.name] if hasattr(n,'name') else [x.id for x in getattr(n,'targets',[]) if isinstance(x,ast.Name)]
        a=n.lineno-1
        while a and L[a-1].startswith('#'): a-=1
        for q in nazwy: d[q]='\n'.join(L[a:n.end_lineno])
    return d
P,B,G,C,Z=(czesci(f) for f in ('plecak.py','bryly.py','gniazda.py','czesci.py','zapis.py'))
def zapisz(n,naglowek,kawalki): (D/n).write_text(naglowek.strip('\n')+'\n\n\n'+'\n\n\n'.join(kawalki)+'\n')
zapisz('worek.py','''"""Worek plecaka, jego fałdy, dno i ściana od pleców, oraz bryły wspólne wszystkim częściom (płat, wałek, pas, sprzączka).

Układ pleców: x w poprzek, y w górę od osi barków, h od płaszczyzny pleców w tył. Każda część pyta worek o położenie
(`Kadlub.tyl`), więc kieszenie, paski i klapa leżą na nim w każdym rozmiarze.
"""
import numpy as np

from bryly import unit

A = np.asarray''',[P[k] for k in ('st','gladko','SCIANA','z_boku','w_tyl','Kadlub','plat','rura','zwezony','wzdluz','tasma','ramka','korpus','WagaPlecow')])
zapisz('klapy.py','''"""Klapa plecaka i dwie kieszenie z klapkami."""
import numpy as np

from bryly import unit
from plecy import promien
from worek import gladko, plat, ramka, rura, st, tasma, wzdluz, zwezony

A = np.asarray''',[P[k] for k in ('Klapa','klapa','kieszenie','_klapka')])
zapisz('dodatki.py','''"""Pasek klapy, sznurek, uchwyt, szelki i ich klamerki."""
import numpy as np

from bryly import unit
from worek import gladko, ramka, rura, st, tasma, wzdluz

A = np.asarray''',[P[k] for k in ('pasek','sznurek','uchwyt','regulator')]+[C[k] for k in ('przekroj_listwy','_tor','kabel')])
zapisz('bryly.py','''"""Siatka plecaka: jawne wierzchołki i ściany w numpy, bez Blendera.

Metry w osiach pliku VRM 0.x: y w górę, przód postaci w -z, lewa strona postaci w -x. Każda bryła jest zamknięta, a kierunek ścian
wynika z jej objętości, więc obrys można podać w dowolną stronę.
"""
import numpy as np

A = np.asarray''',[B[k] for k in ('unit','odchyl','Siatka','krzywa')])
zapisz('plecy.py','''"""Plecy postaci zmierzone na jej pliku: gdzie leży ubranie, za którymi kośćmi idzie i którędy biegnie szelka."""
import numpy as np
from scipy.spatial import ConvexHull, cKDTree

from bryly import krzywa, unit

A = np.asarray''',[G[k] for k in ('promien','trojkaty','Plecy','na_otoczce','h_przod')])
(D/'atlas.py').write_text((M/'atlas.py').read_text())
print(P.keys(),C.keys(),Z.keys())
k=json.loads((M/'karty/plecak-2.json').read_text())
k['warianty'].pop('dorosly-waski')
(D/'karta.json').write_text(json.dumps(k,ensure_ascii=False,indent=1)+'\n')
(D/'palety.json').write_text((M/'palety.json').read_text()+'\n')
