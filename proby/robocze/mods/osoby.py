"""Zapisuje osoby z modyfikacją jako pliki VRM do podglądu w rendererze gry: `osoby.py <katalog> <pozycja>/<poziom>/<osoba> …`."""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'pomiar'))
from warsztat import Warsztat  # noqa: E402

if __name__ == '__main__':
    kat = pathlib.Path(sys.argv[1])
    kat.mkdir(parents=True, exist_ok=True)
    w = Warsztat()
    for x in sys.argv[2:]:
        i, p, kto = x.split('/')
        o = w.ubrana(i, p, kto)
        o.zapisz(kat / ('%s-%s-%s.vrm' % (i, p, kto)))
        print(kat / ('%s-%s-%s.vrm' % (i, p, kto)))
