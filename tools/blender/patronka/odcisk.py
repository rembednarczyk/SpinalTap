"""Odcisk muralu (G-2220): skróty plików generatora i trzech plików gry -> raport.json, na końcu `zrob.sh`.

    python3 -I odcisk.py [--sprawdz]   # sama biblioteka standardowa; --sprawdz niczego nie pisze, kod 1 i lista przy rozjeździe

Obrazu nie da się sprawdzić ponownym biegiem: Blender daje w kilku tekselach inną barwę (30.12: 4 z miliona, do 3/255). Moduły z `../characters` nie są w odcisku:
zmieniają się co kilka dni, a głowa Bronki wychodzi z nich ta sama co do bajta (30.12, po zmianach E6 i E7).
"""
import hashlib
import json
import os
import sys

TU = os.path.dirname(os.path.abspath(__file__))
PAKIETY = os.path.join(TU, '..', '..', '..', 'packages')
RAPORT = os.path.join(TU, 'raport.json')
PLIKI = ('app/public/textures/mural-bronka.png', 'app/public/textures/mural-bronka-low.png', 'engine/src/renderer/mapcity/facade2077/mural-lines.generated.ts')


def skrot(sciezka):
    with open(sciezka, 'rb') as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def odcisk():
    zrodla = sorted(n for n in os.listdir(TU) if n.endswith(('.py', '.sh', '.npz')) and n != os.path.basename(__file__))
    return {'zrodla': {n: skrot(os.path.join(TU, n)) for n in zrodla}, 'pliki': {n: skrot(os.path.join(PAKIETY, n)) for n in PLIKI}}


def rozjazd(zapisany, jest):
    """Co się różni, po jednej linii na plik."""
    return [f'{czesc}: {n}' for czesc in ('zrodla', 'pliki') for n in sorted({*zapisany[czesc], *jest[czesc]}) if zapisany[czesc].get(n) != jest[czesc].get(n)]


if __name__ == '__main__':
    if '--sprawdz' in sys.argv[1:]:
        with open(RAPORT, encoding='utf-8') as fh:
            inne = rozjazd(json.load(fh), odcisk())
        print('\n'.join([*inne, 'mural nie jest z tego generatora: bash tools/blender/patronka/zrob.sh (Blender, kilka minut)'] if inne else ['mural zgodny z odciskiem']))
        sys.exit(1 if inne else 0)
    with open(RAPORT, 'w', encoding='utf-8') as fh:
        fh.write(json.dumps(odcisk(), indent=1) + '\n')
