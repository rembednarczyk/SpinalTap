from ark import *
O='..'
K10=(300,60,1000,454);K40=(400,30,1000,368)
N=['rzezba','neon','holo'];KT=[
('A. Rzeźba z blachy i neonu','11,4 × 6,2 m, wystaje 2,0 m nad ulicę\n1432 trójkąty\nneon 3,6 m², czyli 1,3% ściany\nRuch (plan): ogon i płetwy, powoli',ZO),
('B. Sam neon z rurek','11,6 × 6,2 m, wystaje 1,2 m\n1320 trójkątów\nneon 5,3 m², czyli 2,0% (na granicy)\nRuch (plan): ogon, dwa układy rurek świecą na zmianę',BI),
('C. Hologram','11,3 × 4,7 m, wystaje 1,9 m\n1376 trójkątów z projektorem\nprojektor 0,1%, obraz ok. 23 m² (ok. 8%, półprzezroczysty)\nRuch (plan): cały karp płynie w miejscu',BI)]
a=A();a.tekst('Karp nad Neon Koi: trzy wersje',68,1);a.tekst('Modele wstawione do gry i zdjęte jej kamerą. Rekomendacja: A.',38,0,SZ);a.y+=14
a.kol(KT)
a.rzad([(f'{n}-k10-22',K10,'10 m, 22:00, deszcz') for n in N]);a.rzad([(f'{n}-k40-22',K40,'40 m, 22:00, deszcz') for n in N])
a.rzad([(f'{n}-k80-22',None,'80 m z ulicy: zasłaniają go lampiony i mgła') for n in N]);a.rzad([(f'{n}-dach-22',None,'z dachu naprzeciwko, 22:00') for n in N]);a.rzad([(f'{n}-k10-13',K10,'10 m, 13:00 (front w cieniu)') for n in N])
a.zapis(f'{O}/karp.png')
P10=(420,110,900,560);P40=(400,110,840,450)
a=A();a.tekst('Patronka szwów na klinice: dwie wersje',68,1);a.tekst('Miejska lekarka w fartuchu i płaszczu, z igłą i nicią. Rekomendacja: A.',38,0,SZ);a.y+=14
a.kol([('A. Płaskorzeźba w kapliczce','2,5 × 5,4 m, głębokość 0,6 m, 1179 trójkątów\nneon 0,9 m², czyli 0,7% ściany\nRuch (plan): nić, ściegi zapalają się kolejno',ZO),('B. Hologram','2,3 × 5,3 m, 1,1 m od ściany, 1190 trójkątów\nprojektor 0,3%, obraz ok. 7 m² (ok. 6%)\nRuch (plan): ręka z igłą, linie obrazu',BI)])
for k,c,t in[('p10-22',P10,'10 m, 22:00, deszcz'),('p40-22',P40,'40 m, 22:00 (powiększenie)'),('p80-22',None,'80 m, 22:00: prawie niewidoczna'),('p10-13',P10,'10 m, 13:00')]:a.rzad([(f'{n}-{k}',c,t) for n in['relief','pholo']])
a.zapis(f'{O}/patronka.png')
AT='Trzy okna, razem ok. 11,8 × 2,9 m (34 m², ok. 13% ściany), 108 trójkątów. Zastępuje okna, które już świecą, i jest od nich ciemniejsze (średnia jasność 0,43 zamiast 0,76). Drzwi zostają wolne, okno z roletą bez zmian. Ruch (plan): ryby, bąble i smugi światła. Koszt wyglądu: z ulicy nie widać już wnętrza baru.'
a=A();a.tekst('Akwarium w oknach Neon Koi',68,1);a.tekst(AT,38);a.y+=14
a.rzad([('dzis-a10-22',None,'dziś, 10 m, 22:00'),('akw-a10-22',None,'z akwarium, 10 m, 22:00')]);a.rzad([('akw-a4-22',None,'z bliska, 4 m'),('akw-a40-22',None,'ok. 40 m, 22:00')]);a.rzad([('akw-a10-13',None,'10 m, 13:00')])
a.zapis(f'{O}/akwarium.png')
a=A();a.tekst('Szkice P4: karp, patronka, akwarium',76,1);a.tekst('Modele wstawione do żywej gry, zdjęte jej kamerą o 22:00 w deszczu. Na żółto rekomendacje.',38,0,SZ);a.y+=20
a.tekst('1. Karp nad Neon Koi',56,1);a.y+=8;a.kol(KT);a.rzad([(f'{n}-k10-22',K10,'z 10 m') for n in N]);a.rzad([(f'{n}-k40-22',K40,'z 40 m') for n in N]);a.rzad([('rzezba-k80-22',None,'z 80 m, ulica: karpia prawie nie widać'),('rzezba-dach-22',None,'A z dachu naprzeciwko'),('rzezba-k10-13',K10,'A o 13:00')])
a.y+=10;a.tekst('2. Patronka szwów na klinice',56,1);a.y+=8
a.kol([('A. Płaskorzeźba w kapliczce','2,5 × 5,4 m, 1179 trójkątów\nneon 0,7% ściany, ruch (plan): nić',ZO),('B. Hologram','2,3 × 5,3 m, 1190 trójkątów\nprojektor 0,3%, obraz ok. 6% ściany, ruch (plan): ręka',BI)])
a.rzad([('relief-p10-22',P10,'z 10 m'),('pholo-p10-22',P10,'z 10 m')]);a.rzad([('relief-p40-22',P40,'z 40 m'),('pholo-p40-22',P40,'z 40 m')])
a.y+=10;a.tekst('3. Akwarium w oknach Neon Koi',56,1);a.y+=8;a.tekst(AT,36);a.y+=10;a.rzad([('dzis-a10-22',None,'dziś'),('akw-a10-22',None,'z akwarium, 10 m')])
a.zapis(f'{O}/szkice.png')
