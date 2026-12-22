"""Jeden zestaw parametrów protezy lewej ręki; cztery wartości = cztery poziomy wykonania. Wymiary w metrach, kąty w stopniach.
Kąt na obwodzie ręki: 0 tył, 90 strona zewnętrzna, 180 przód, 270 od ciała (ręka opuszczona). O = zdrowa ręka + 4 mm."""
K4 = {}
def dod(nazwa, a, b, c, d): K4[nazwa] = (a, b, c, d)
#    parametr            1 z odzysku     2 seryjna   3 służbowa   4 na miarę
dod('naramiennik',       None,           .002,       .000,        None)       # odsunięcie od O, None = brak
dod('oslona_ramienia',   None,           .000,      -.001,       -.004)
dod('oslona_przedr',     .009,           .000,      -.001,       -.004)
dod('przedr_przesuw',    .014,           0.,         0.,          0.)
dod('przedr_obrot',      12.,            0.,         0.,          0.)
dod('przedr_katy',       (-70, 215),     None,       None,        None)       # None = pełny obwód
dod('oslona_dloni',      .003,          -.001,      -.002,       -.004)
dod('palce_bez_oslon',   ('Ring', 'Middle'), (),     (),          ())
dod('fasety',            14,             18,         8,           0)          # podział obwodu osłon; 8 = kanciaste
dod('szczelina_lokcia',  .160,           .062,       .024,        0.)
dod('szczelina_nadg',    .032,           .014,       .005,        0.)
dod('beben_lokcia',      0,              0,          1,           0)          # zamknięty bęben i nakładka
dod('kable_n',           3,              1,          0,           0)
dod('kable_sr',          .009,           .007,       0.,          0.)
dod('kable_petla',       .045,           .004,       0.,          0.)
dod('opaski',            1,              0,          0,           0)
dod('styk',              'klamry',       'sruby',    'opaska',    'bizuteria')
dod('styk_szpara',       .0065,          .003,       .0015,       0.)
dod('blizna',            1.,             .1,         0.,          0.)
dod('zuzycie',           .8,             .2,         .3,          0.)
dod('polysk',            .1,             .35,        .2,          .6)
dod('szew',              6,              4,          3,           4)          # szerokość rysowana, mm x 0,5
dod('znak',              'tabliczka',    'marka',    'numer',     'ukryty')
dod('skorny',            0,              0,          0,           1)          # osłoną jest siatka zdrowej ręki
dod('opaska_szer',       .022,           .022,       .014,        .024)
KOLORY = dict(
 ivory=('#c9b98a', '#e2d8bb', '#2f4a6b', '#f4d6c2'), ivory2=('#8f8257', '#b9ae92', '#5b7a9c', '#e3ab93'), dark=('#2b2f36', '#2b2f36', '#14181f', '#2b2f36'),
 dark2=('#41474f', '#41474f', '#223650', '#41474f'), copper=('#8a4b32', '#c8783a', '#14181f', '#c79a4b'), black=('#0d0e13', '#0d0e13', '#0b0d12', '#8a6430'),
 glow=('#0d0e13', '#7dffe4', '#45e8ff', '#fff6ec'), amber=('#5f7f78', '#d9622b', '#d5dbe0', '#efe6dc'), steel=('#7f8992', '#7f8992', '#7f8992', '#f0d592'),
 orange=('#d9622b', '#d9622b', '#d5dbe0', '#c79a4b'), rubber=('#1b1d24', '#1b1d24', '#14181f', '#1b1d24'), red=('#a03328', '#a03328', '#14181f', '#8a6430'),
 scar=('#b5655a', '#e39a8a', '#f6d2b6', '#f4d6c2'), skin=('#eec3a8', '#f6d2b6', '#f6d2b6', '#f4d6c2'), fore=('#5f7f78', '#e2d8bb', '#2f4a6b', '#f4d6c2'), fore2=('#43605a', '#b9ae92', '#5b7a9c', '#e3ab93'))
def poziom(n):
    p = {k: v[n - 1] for k, v in K4.items()}; p['n'] = n; p['kol'] = {k: v[n - 1] for k, v in KOLORY.items()}; return p
NAZWY = {1: 'z odzysku', 2: 'seryjna', 3: 'służbowa', 4: 'na miarę'}
