"""Krótkie testy partii 1. Jedno polecenie: `python3 -m pytest -q testy` (w katalogu partii, ok. minuty)."""
import ast
import hashlib
import json
import pathlib
import subprocess
import sys

import numpy as np
import pytest

PARTIA = pathlib.Path(__file__).resolve().parent.parent
MODS = PARTIA / 'mods'
sys.path[:0] = [str(MODS), str(MODS / 'pomiar')]
import polacz  # noqa: E402
import warsztat  # noqa: E402
import geometria  # noqa: E402

KARTY = warsztat.KARTY
LIMIT_LINII, LIMIT_FUNKCJI = 500, 120


@pytest.fixture(scope='module')
def w():
    return warsztat.Warsztat(('m',))


@pytest.fixture(scope='module')
def oba():
    return warsztat.Warsztat(('m', 'k'))


def skrot(m):
    return hashlib.sha256(b''.join(np.asarray(m[k]).tobytes() for k in sorted(m) if isinstance(m[k], np.ndarray))).hexdigest()


def odwroc(x):
    if isinstance(x, dict):
        return {k: odwroc(x[k]) for k in reversed(list(x))}
    return [odwroc(v) for v in x] if isinstance(x, list) else x


@pytest.mark.parametrize('przesuniecie', range(len(polacz.POZIOMY)))
@pytest.mark.parametrize('i', KARTY)
def test_piaty_poziom_z_wymieszanych_wartosci_sie_buduje(w, i, przesuniecie):
    for v in range(len(polacz.GESTOSCI)):
        m = w.buduj(i, None, 'm', v, par=polacz.wymieszany(i, przesuniecie))[0]
        assert len(m['T']) > 0
        assert all(np.isfinite(m[k]).all() for k in m if isinstance(m[k], np.ndarray) and m[k].dtype.kind == 'f')


def test_dwa_procesy_daja_te_same_bajty():
    kod = 'import sys,hashlib;sys.path[:0]=%r;import warsztat as W,polacz,test_partia1 as t;w=W.Warsztat(("m",));print([t.skrot(w.buduj(i,p)[0]) for i in W.KARTY for p in polacz.POZIOMY],hashlib.sha256(w.png).hexdigest())' % [str(MODS), str(MODS / 'pomiar'), str(PARTIA / 'testy')]
    a, b = (subprocess.run([sys.executable, '-c', kod], capture_output=True, text=True, check=True, env={'PATH': '/usr/bin:/bin', 'PYTHONHASHSEED': z}).stdout for z in ('1', '2'))
    assert a == b and len(a) > 700


def test_kolejnosc_kluczy_w_json_nic_nie_zmienia(w, monkeypatch):
    przed = [skrot(w.buduj(i, p)[0]) for i in KARTY for p in polacz.POZIOMY]
    stare = polacz.wczytaj
    monkeypatch.setattr(polacz, 'wczytaj', lambda *a: odwroc(stare(*a)))
    assert [skrot(w.buduj(i, p)[0]) for i in KARTY for p in polacz.POZIOMY] == przed


def test_nazwa_i_numer_poziomu_tylko_w_polacz():
    for f in [*MODS.glob('*.py'), *(MODS / 'pomiar').glob('*.py')]:
        if f.name == 'polacz.py':
            continue
        zle = [(f.name, n.lineno, n.value) for n in ast.walk(ast.parse(f.read_text())) if isinstance(n, ast.Constant) and n.value in polacz.POZIOMY]
        assert not zle, zle


@pytest.mark.parametrize('i', KARTY)
def test_trojkaty_w_limicie_i_kazda_wersja_lzejsza(w, i):
    limity = json.loads((PARTIA / 'raport.json').read_text())['trojkaty']
    for p in polacz.POZIOMY:
        n = [len(w.buduj(i, p, 'm', v)[0]['T']) for v in range(len(polacz.GESTOSCI))]
        assert all(a <= b for a, b in zip(n, limity['%s/%s' % (i, p)]['limit'])), (p, n)
        assert n == sorted(n, reverse=True) and len(set(n)) == len(n), (p, n)


@pytest.mark.parametrize('kto', ['m', 'k'])
@pytest.mark.parametrize('p', polacz.POZIOMY)
def test_kazdy_koniec_pasa_dotyka_ramy(oba, p, kto):
    for v in range(3):  # najdalsza wersja nie ma pasów
        r = geometria.konce_pasow(oba.buduj(KARTY[2], p, kto, v)[0])
        assert len(r) == 4 and max(r.values()) <= geometria.PROGI['pas_mm'], (p, kto, v, r)


def test_rama_odsunieta_od_pasow_oblewa(oba):
    """Zły przykład: rama odsunięta o 20 mm do tyłu, pasy zostają."""
    m = dict(oba.buduj(KARTY[2], polacz.POZIOMY[1])[0])
    m['P'] = m['P'].copy()
    m['P'][[not m['id'][c].startswith('pas-') for c in m['cz']], 2] += .02
    assert min(geometria.konce_pasow(m).values()) > geometria.PROGI['pas_mm']


def test_rozmiar_plikow_i_funkcji():
    for f in MODS.rglob('*.py'):
        t = f.read_text()
        assert t.count('\n') <= LIMIT_LINII, f
        for n in ast.walk(ast.parse(t)):
            if isinstance(n, ast.FunctionDef):
                assert n.end_lineno - n.lineno < LIMIT_FUNKCJI, (f.name, n.name)
