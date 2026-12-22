"""Jeden zestaw parametrów protezy lewej ręki; cztery wartości = cztery poziomy wykonania. Wymiary w metrach, kąty w stopniach.
Kąt na obwodzie ręki: 0 tył, 90 strona zewnętrzna, 180 przód, 270 od ciała (ręka opuszczona). O = zdrowa ręka + 4 mm."""
K4 = {}
def dod(nazwa, a, b, c, d): K4[nazwa] = (a, b, c, d)
#    parametr            1 z odzysku     2 seryjna   3 służbowa   4 na miarę
dod('naramiennik',       None,           .002,       .007,        None)       # odsunięcie od O, None = brak
dod('oslona_ramienia',   None,          -.001,       .002,       -.004)
dod('oslona_przedr',     .009,          -.001,       .001,       -.004)
dod('przedr_przesuw',    .014,           0.,         0.,          0.)
dod('przedr_obrot',      12.,            0.,         0.,          0.)
dod('przedr_katy',       (-70, 215),     None,       None,        None)       # None = pełny obwód
dod('oslona_dloni',      .003,          -.001,      -.002,       -.004)
dod('palce_bez_oslon',   ('Ring', 'Middle'), (),     (),          ())
dod('fasety',            14,             18,         8,           0)          # podział obwodu osłon; 8 = kanciaste
dod('szczelina_lokcia',  .160,           .084,       .016,        0.)
dod('szczelina_nadg',    .032,           .030,       .003,        0.)
dod('beben_lokcia',      0,              0,          1,           0)          # zamknięty bęben i nakładka
dod('kable_n',           3,              0,          0,           0)
dod('kable_sr',          .009,           0.,        0.,          0.)
dod('kable_petla',       .045,           0.,         0.,          0.)
dod('opaski',            1,              0,          0,           0)
dod('styk',              'klamry',       'sruby',    'opaska',    'bizuteria')
dod('styk_szpara',       .0065,          .003,       .0015,       0.)
dod('blizna',            1.,             .1,         0.,          0.)
dod('zuzycie',           1.,             .6,         .3,          0.)
dod('polysk',            0.,             0.,         .25,         .75)
dod('szew',              6,              4,          3,           4)          # szerokość rysowana, mm x 0,5
dod('znak',              'tabliczka',    'marka',    'numer',     'ukryty')
dod('skorny',            0,              0,          0,           1)          # osłoną jest siatka zdrowej ręki
dod('opaska_szer',       .022,           .022,       .014,        .040)
# dodane po ocenie na ślepo
dod('silownik',          1,              1,          0,           0)          # widoczny siłownik przez łokieć (kości J_Mod_L_*)
dod('szczelina_plyt',    0.,             5.,         0.,          0.)         # stopnie; prawdziwa szczelina między dwiema płytami osłony
dod('ciegna',            2,              0,          0,           0)          # stalowe cięgna z przedramienia do gołych palców
dod('palce_brak',        ('Little',),    (),         (),          ())         # zostaje tylko nasada
dod('dlon_szer',         1.,             1.,         .92,         1.)
dod('oslona_klykci',     0,              0,          1,           0)
dod('mankiet',           0.,             0.,         0.,          .038)       # druga złota obręcz, na przedramieniu
dod('porcelana',         0,              0,          0,           1)          # powłoka w innym odcieniu niż skóra; 0 = kolor skóry
dod('rzezba',            0.,             0.,         0.,          1.)         # wysklepienie mięśni powłoki
KOLORY = dict(
 ivory=('#c9b98a', '#bcc0bb', '#3b618f', '#e6e9f0'), ivory2=('#8f8257', '#8d928e', '#86abd4', '#b9a06a'), dark=('#2b2f36', '#2b2f36', '#14181f', '#2b2f36'),
 dark2=('#41474f', '#41474f', '#24405f', '#41474f'), copper=('#8a4b32', '#c8783a', '#14181f', '#d2a045'), black=('#0d0e13', '#0d0e13', '#0b0d12', '#8a6430'),
 glow=('#0d0e13', '#7dffe4', '#45e8ff', '#fff6ec'), amber=('#5f7f78', '#d9622b', '#d5dbe0', '#d2a045'), steel=('#7f8992', '#7f8992', '#7f8992', '#f0d592'),
 orange=('#c96a3a', '#d9622b', '#e4e9ee', '#c79a4b'), rubber=('#1b1d24', '#1b1d24', '#14181f', '#1b1d24'), red=('#a03328', '#a03328', '#14181f', '#8a6430'),
 scar=('#b5655a', '#e39a8a', '#f6d2b6', '#f4d6c2'), skin=('#eec3a8', '#f6d2b6', '#f6d2b6', '#e6e9f0'), fore=('#5f7f78', '#bcc0bb', '#3b618f', '#e6e9f0'), fore2=('#43605a', '#cdbd86', '#86abd4', '#b9a06a'))
WARIANT = {5: (4, dict(porcelana=0, polysk=.6, opaska_szer=.024, mankiet=0., rzezba=0.), dict(skin='#f4d6c2', ivory='#f4d6c2', ivory2='#e3ab93', copper='#c79a4b', amber='#efe6dc'))}   # 5 = poziom 4 w kolorze skóry
def poziom(n):
    if n in WARIANT: b, zm, kol = WARIANT[n]; p = poziom(b); p.update(zm); p['kol'].update(kol); return p
    p = {k: v[n - 1] for k, v in K4.items()}; p['n'] = n; p['kol'] = {k: v[n - 1] for k, v in KOLORY.items()}; return p
NAZWY = {1: 'z odzysku', 2: 'seryjna', 3: 'służbowa', 4: 'na miarę', 5: 'na miarę, kolor skóry'}
