import re
P='docs/plany/kolejka-adr-22-12.md'
t=open(P,encoding='utf-8').read()
E='engine/ui/tools'
head,rest=t.split('## Kolejność\n',1)
table,tail=rest.split('\n## Co blokuje użytkownik\n',1)
lines=[l for l in table.split('\n') if l.startswith('|')]
rows=[[c.strip() for c in l.strip().strip('|').split('|')] for l in lines[2:]]
assert all(len(r)==7 for r in rows),[r for r in rows if len(r)!=7]
gone={2,3,4,5,6,8,9,10,12,13,14,17,18,19,20,21,29,32,33,43,54,58,142,143,144,149,158,159,160,161,163,164,168,169,170,171,196,197,198,199}
ids={int(r[0]) for r in rows}; assert gone<=ids,gone-ids
rows=[r for r in rows if int(r[0]) not in gone]
R={int(r[0]):r for r in rows}
def s(n,**k):
    for a,v in k.items(): R[n][{'krok':1,'etap':2,'zakres':3,'roz':4,'dep':5,'obszar':6}[a]]=v
s(7,dep='0145 etap 2 (te same dłonie); nie razem z H1 P2')
s(11,dep='nic; następny krok H1'); s(15,dep='H1 K4'); s(16,dep='H1 K4 i P2, na końcu H1')
s(24,dep='E5a'); s(25,dep='nic; nowa wersja zapisu'); s(27,dep='E4a')
s(31,zakres='quickhacki i kierunkowskazy z pada (krzyżak, użytkownik 23.12)',dep='E4b')
s(34,dep='E3g'); s(35,dep='E3h: klatka do 33 ms, także z nowym wyglądem')
s(36,zakres='automatyczna jakość; zmiana ostrości pokazana na zdjęciach')
s(38,dep='nic'); s(42,dep='nic, może iść od razu')
s(44,zakres='tempo pościgu (G-1839), zwalnianie we mgle, dojazd blokady w zwolnionym czasie (G-2099)',dep='nic')
s(46,dep='nic'); s(47,dep='nic')
s(48,zakres='drobne błędy pościgu: G-1856, G-1692, reszta G-1803 (bez G-1894)',dep='6i')
s(60,dep='P3a')
s(65,zakres='wspólny opis uderzającego i lot pieszego, z G-2102',dep='nic')
s(66,dep='0136 5'); s(69,dep='0136 6'); s(70,dep='0136 10'); s(71,dep='0136 10 i 11'); s(72,dep='0136 6; razem z resztą G-1803 (0116 6o)')
s(75,dep='0136 5–13'); s(80,dep='nic')
s(84,dep='scalenie #2218 (te same schody)')
s(88,zakres='raport próby Starego Miasta i sztuczna dzielnica poza grafem dla testów')
s(96,dep='E6c, 0143 P3-grunt')
s(103,zakres='rejestr zabytków: graffiti na 143 domach i 11 domów wątpliwych (ślady zużycia już zdjęte, #2212)',dep='odpowiedź użytkownika o graffiti')
s(105,dep='nic'); s(117,zakres='powrót patroli do 300,25 s po rozroście mapy (G-1752)',dep='odpowiedź użytkownika o rewirach; potrzebne przy wznowieniu rozrostu')
s(120,dep='0138 E1'); s(121,dep='0138 E2, pomiar na telefonie (0079 E3g)')
s(123,dep='0116 G-1894, 6i i 6k'); s(127,dep='nic')
s(129,zakres='kroki na bruku, metalu, w kałuży, we wnętrzu; do sprawdzenia deski (G-2084)')
s(131,zakres='**wyróżnik 4:** zmiana urazy gangu z rozmowy, `gangMood` i `GangVerdictGiven`')
s(132,dep='0062 T1 (Trybunał), kurator')
s(135,dep='razem z 0135 1; tekst pokazany użytkownikowi')
s(137,dep='0110 3c, potem osobna zgoda użytkownika')
s(146,dep='nic'); s(147,dep='nic'); s(162,dep='nic')
s(179,dep='H7')
s(185,dep='H6; pomiar 0079 E3g'); s(190,dep='E6–E9; liczone od 28.12'); s(191,dep='nic')
s(192,dep='E6a z wynikiem co najmniej 95% par; po 0106 E7')
s(201,dep='E8a; od szóstego pliku E13'); s(202,zakres='poziom zamożności w kartach postaci, stali bywalcy z poziomem z ręki',dep='E8a, K15')
n=[202]
def new(krok,etap,zakres,roz,dep,obszar=E):
    n[0]+=1; return [str(n[0]),krok,etap,zakres,roz,dep,obszar]
C='ciężkie'
frag='ocena fragmentu'
top=[
new(C,'0145 2','pełny ruch kości u reszty obsady, w toku; film dla użytkownika przed scaleniem','bez wyceny','nic'),
new(C,'0145 3','czy reguła dłoni nad ziemią (#2190, #2196) jest jeszcze potrzebna; pięć wyjątków Moriego (G-2254)','bez wyceny','0145 2'),
new(C,'0145 4','odłożone poprawki ruchów: G-2054, G-2055, G-2174, G-2179','bez wyceny','0145 2'),
new(C,'0132 E8s','nowa Seki według wzoru z 29.12, w toku (runda 6)','L','do gry po zgodzie użytkownika na arkusz'),
new(C,'0143 ocena','niezależna ocena fragmentu od kliniki do Neon Koi, próg 8/10 w każdej cesze','S, bez kodu','nic'),
new(C,'0079 E3g','pomiar z telefonem: części pełnej mocy (`?koszt=moc`), dodatkowy kadr, czas startu, wnętrze Neon Koi','S','użytkownik z telefonem','pomiar'),
new(C,'0079 E3h','co ujmujemy z pełnej mocy, żeby klatka zeszła do 33 ms','M','E3g'),
new(C,'0143 P2','włączenie nowego wyglądu dla gracza, nowe migawki NPR','M','ocena 8/10, 0079 E3h (33 ms), G-2282 (#2222); decyzje użytkownika z listy niżej'),
new(C,'0143 P3c-brama','Brama Krakowska: bryła i oś (G-2084), dziedziniec, ganki, pająk, rysa i mur ze światła','L',frag),
new(C,'0143 P3b','reszta wschodniego Krakowskiego i nadbudowy w reszcie miasta','M',frag),
new(C,'0143 P3c','Stare Miasto i warstwa 2077 na zabytkach','M','P3b, P3c-brama'),
new(C,'0143 P3d','targ i Podzamcze','M','P3b'),
new(C,'0143 P3e','zachodnie Krakowskie, Plac Litewski, Niecała, Chopina','M','P3b'),
new(C,'0143 P3f','Czechówka, Podwale, doki','S','P3d'),
new(C,'0143 P3g','drzewa i mała architektura','M',frag),
new(C,'0143 P3h','widok z góry: dachy Starego Miasta i bliskie wieżowce','L','P3c'),
new(C,'0143 P3-grunt','lżejsza siatka gruntu bez zmiany obrazu; nie blokuje innych etapów miasta','M','nic'),
new(C,'0143 P3a-4','sterczyny, arkady i prześwit koronki kliniki, „później” (użytkownik 30.12)','do wyceny','nic'),
new(C,'0142 C0','miejsce w `toon-shader.ts`, obraz bez zmian','S','nic, można od razu'),
new(C,'0142 C1','nowe cieniowanie postaci za `?shading=sheet`','M','C0'),
new(C,'0142 C2','strojenie: tłum, barwione ubrania, rekwizyty, neony na postaciach','M','C1'),
new(C,'0142 C3','film, pomiary i niezależna ocena','S','C2'),
new(C,'0142 C4','włączenie dla gracza, stary wygląd pod przełącznikiem','M','C3 co najmniej 7/10 w każdym punkcie'),
]
def after(i,*new_rows):
    k=next(j for j,r in enumerate(rows) if r[0]==str(i)); rows[k+1:k+1]=new_rows
def before(i,*new_rows):
    k=next(j for j,r in enumerate(rows) if r[0]==str(i)); rows[k:k]=new_rows
before(41,new('5','0116 G-1894','zegar szukania i posiłków w czasie świata; przed 0139 E1','S','nic, może iść od razu','sim'))
after(109,new('7','0111 3f','datek raz na występ, zapamiętany w zapisie (G-1067); można z 3b','S','nic; nowa wersja zapisu','sim i `persistence`'))
L='luźne'
before(162,new(L,'0132 E13','limit pamięci modeli w MiB (dawne 0076 5a; G-585, G-590, G-2040)','S','nic'))
after(202,
 new(L,'0132 K0','szkielet katalogu modyfikacji','M','nic'),
 new(L,'0132 K1','trzy pierwsze pozycje katalogu; mierzy, ile trwa partia','M','K0'),
 new(L,'0132 K1b–K11b','17 partii katalogu, kolejność i zależności w tabeli ADR-u','M każda','K0, K1'),
 new(L,'0132 K12–K14','cztery partie: ręka i noga od stawu, świecąca skóra, laska, żuchwa','M każda','jak w tabeli ADR-u'),
 new(L,'0132 K15','złożenie: osiem osób z kart','M','K1–K11b'),
 new(L,'0132 E10','kreator ubrań, z hełmem i kamizelką z 0086 U1 i U2','L','nic (E3d, E3e i E4 w main)'),
 new(L,'0132 E11','kurtka Hebi własnej roboty, potem reszta z 11 ubrań','M na partię','E10'),
 new(L,'0132 E12','osiem wszczepów z ekwipunku widocznych na Seki','L','E8s, E10, K0 i partie z tymi częściami'),
 new(L,'0132 T1','nowy tłum: głowy, ciała, fryzury, stroje, wersje L0–L3','L','K1'),
 new(L,'0132 T2','nowy tłum za parametrem startu','L','T1'),
 new(L,'0132 T3','pełna biblioteka, zamożność, reguła sąsiedztwa','L','T2'),
 new(L,'0132 T4','cień, rzadsze pozy daleko, usypianie zasłoniętych','M','T2'),
 new(L,'0132 T5','sprzedawcy i nieruchome figury z tej samej biblioteki','M','T3'),
 new(L,'0132 T6','film, ślepa ocena i włączenie','S','T4, T5, E13; zgoda użytkownika'),
 new(L,'0132 T7','przechodnie, kierowcy, metro, dzieci','L','T6'))
before(179,new(L,'0031 H7','scena opisuje się sama (`PlaceScene`), bo blokuje 0099 W8','M','nic','sim i engine'))
before(186,new(L,'0121 E11','sekcja „Teraz” pokazuje decyzje z ostatnich 7 dni','S','nic, pierwszy z 0121'))
U='po umówionych'
end=[
 new(U,'0057 E3','„Poprzednio” w UI','S','nie obok 0141 E4'),
 new(U,'0057 E4','„Poprzednio” w aplikacji','M','E3; nie obok 0057 E2a'),
 new(U,'0141 E4','uraza gangu na mapie i przy wejściu do dzielnicy','M','0141 E1; nie obok 0106 E7 ani 0057 E3'),
 new(U,'0141 E5','komunikat po zmianie stanu i po wyroku','S','0141 E4'),
 new(U,'0106 E7','cicha trasa, 3 PR-y; poniżej 20% par z lepszą drogą po pierwszym reszta nie powstaje','M, M, S','E5a i E5b; drugi PR po 0107 E4e; przed E6b'),
 new(U,'0099 W9','pokoje, które pamiętają: klinika i Koi, 3 PR-y','S, S, M','W8; trzeci PR po H1 K4 i H6'),
 new(U,'0099 W10','kapsuła na Jezuickiej, mieszkanie Seki, 4 PR-y','M, S, M, S','W9'),
]
rows=top+rows+end
assert len({r[0] for r in rows})==len(rows)
table='\n'.join(lines[:2]+['| '+' | '.join(r)+' |' for r in rows])+'\n'
head='''# Kolejka etapów z otwartych ADR-ów (22.12, stan 31.12)

Jedna lista etapów, które zostały w `docs/adr` (wiersz znika po scaleniu, numery zostają; nowe wiersze od 31.12 mają numery od 203). Kroki 1–9 to kolejność z sekcji 6 przeglądu (`docs/plany/przeglad-adr-22-12.md`), przyjęta przez użytkownika 22.12 (`docs/decyzje.md`, „Przegląd otwartych ADR-ów: osiem odpowiedzi”). Wyróżniki są pogrubione. Zakres, liczby i test przyjęcia każdego etapu są w jego ADR-ze; gdy ta tabela mówi co innego niż ADR, obowiązuje ADR. Po scaleniu etapu wykreśl jego wiersz tutaj, a w ADR-ze oznacz go „(zrobione DD.MM, #N)”.

## Jak czytać
- **Grupa „ciężkie”** idzie przed krokami 1–9: pełny ruch obsady (29.12), nowa Seki i „Pełna moc”. Kolejność „Pełnej mocy” (`docs/decyzje.md`, 24.12 i „Plan po pomiarze pełnej mocy na telefonie”, 29.12): ocena fragmentu, pomiar części, co ujmujemy, włączenie, Brama Krakowska, reszta miasta. Z „Kolejności ciężkich prac” (27.12) wszystko jest w main. Miejsce 0142 w tej grupie jest umowne.
- **Generator postaci (0132) ma jedno stałe miejsce**, aż Mori i Seki będą w grze (zgody z 23.12, pkt 10). Mori jest w grze od 29.12 (#2195), zostaje E8s. Reszta kolejki korzysta z dwóch pozostałych miejsc.
- **Dwa miejsca na ADR-y naraz, w rozłącznych obszarach:** jedno bierze najwyższy wolny wiersz „sim”, drugie najwyższy wolny „engine/ui/tools”. Wiersz z dwoma obszarami zajmuje oba. Trzecie miejsce jest na glitche.
- **Wolny** znaczy: wszystko z kolumny „Zależy od” jest w main. Zablokowany wiersz się omija, a nie czeka na niego.
- **Krok „luźne”** nie ma miejsca w sekcji 6. Takie etapy wypełniają obszar, w którym nic innego nie jest wolne. Kolejność między ADR-ami w tej grupie jest umowna.
- **„Po umówionych”** to cztery pomysły i kapsuła przyjęte 23.12 (pkt 8 i 9), za rzeczami umówionymi.
- Rozmiary: S mały, M średni, L duży PR; ocena z kodu, nie w dniach.

## Zasady wspólne
- **Wersja zapisu.** Na main jest 70 (31.12). Bierze następną wolną ten PR, który wejdzie pierwszy, a reszta przesuwa numer przy aktualizacji gałęzi. Czekają: 0106 E3, 0089 8b, 0111 3f, 0135 etap 2 oraz G-1500 i G-1366 pkt 2, które można dołączyć do najbliższego podbicia.
- **Złoty hash:** zgoda ogólna z 23.12 na przyjęte zmiany i naprawy z rejestru (`docs/decyzje.md`, „Zgody na zmiany zachowania gry”, pkt 1). Nowe pomysły na rozgrywkę wracają do użytkownika.
- **Duże klasy:** H2, H11, H12 i H15 z 0031 nie mają wiersza, bo dzielimy je, gdy blokują zaplanowaną pracę (zgoda 23.12). H11 idzie przed modelami z generatora w tłumie.
- **Dług po H4 (#2038):** to samo zerowanie „nowej drogi” jednostki jest napisane trzy razy (`police-stages.ts`, `police-pursuit.ts`, `police-block.ts`), a siatka testów nie widzi ustawienia blokady z drugiej strony (`lineUp(..., false)`).
- **Do sprawdzenia przed 0143 P2 (uwagi z P1, 23.12):** migotanie w ruchu, udział cieni i przerywana kreska na ramie drzwi Ramen.
- **Glitche obok:** G-079 odblokowuje 0062 D1 (razem z G-633) i 0111 3e; G-2282 (#2222) jest warunkiem 0143 P2.
- **Poza kolejką:** głosy (0060 G) czekają na decyzję użytkownika, rozrost mapy (0114) na warunki wznowienia z ADR-u, a lżejsze tekstury (0076) na ocenę użytkownika na telefonie.

'''
tail='''- **Odpowiedzi (31.12):** graffiti na zabytkach (0062 N1); wejście Seki, mundurek i widoczne wszczepy (0132 E8s i E12); tytuł muralu z Bronką (0140); rewiry patroli (0114 N3).
- **Przed 0143 P2:** dwa kadry (klinika i deptak), farba w całości, słabsza albo wcale, światło neonów na postaciach.
- **Zdjęcia:** cztery ściany Trybunału (0062 T1, od niego zależy 0141 E2), jeśli nie znajdzie się zdjęć na czystej licencji.
- **Telefon:** pomiar 0079 E3g i klucz podpisu APK (0079 E3f).
- **Gra i filmy:** walka w W-3 (0089 8b, 7b), film pełnego ruchu obsady (0145 2), arkusz nowej Seki (0132 E8s), ocena kadrów świadka (0138).

## Projekty z 23.12 (wiersze „po umówionych”)
Projekty po krytyce leżą w `docs/plany/pomysly-23-12/`: `poprzednio.md` (0057 E3, E4), `uraza.md` (0141 E1, E4, E5), `cicha-trasa.md` (0106 E7), `pokoje.md` (0099 W9), `kapsula.md` (0099 W10). Żaden nie zmienia zapisu ani złotego hasha.
- **Kolizje:** cicha trasa i uraza zmieniają ten sam panel mapy (także 0107 E4e), „Poprzednio” i uraza ten sam typ komunikatu; robić po kolei.

## Odchudzanie miasta
Plan i wyniki: `docs/plany/odchudzanie-miasta.md` i pomiary w ADR-0079. Klatkę trzyma karta, więc dalszy ciąg to 0079 E3g i E3h.
'''
open(P,'w',encoding='utf-8').write(head+'## Kolejność\n'+table+'\n## Co blokuje użytkownik\n'+tail)
print(len(rows))
