# Centrum Kultury (`centrum-kultury`)

Centrum Kultury w Lublinie (Peowiaków 12, OSM r1071050, `amenity=community_centre`, `building=public`, 2 kondygnacje w OSM, środek bryły (−132,6; −232,2)) na Krakowskim Przedmieściu, komórka `krakowskie-0-0`. Bryła ma trzy dziedzińce (pierścienie `inner` w67884879, w67884880, w67884917). Od zachodu przylega trawnik Placu Lecha Kaczyńskiego (w67884913), od południa parking w356947938 ze szlabanem (n9287071949), od północy ulica Peowiaków. Plan zmian: ADR-0111 (program dnia i drobne gesty, decyzje użytkownika z 29.11). Stan gry na `7b8ab3ba`.

## Historia
Gmach powstał jako zespół klasztorny i szkolny, a dziś jest najważniejszym domem kultury miasta: sale, galerie, kawiarnia, ogrody na dachach i podwórza. Wokół niego i na pobliskim Krakowskim Przedmieściu odbywają się festiwale: Carnaval Sztukmistrzów (nowy cyrk, linoskoczkowie), Noc Kultury, koncerty plenerowe. Szczegóły historii budynku (zakon, daty przebudów) sprawdzi kurator topografii przy przeglądzie karty, z hasła Wikipedii z tagu OSM (`pl:Centrum Kultury w Lublinie`).

W 2077 CK jest jednym z ostatnich miejsc w Śródmieściu, którego nie wykupiła żadna korporacja: miasto trzyma je dla ulicy. Przed wejściem zawsze coś się dzieje: rano ktoś maluje mural na rusztowaniu, po południu grają muzycy i żongluje sztukmistrz, wieczorem na ścianie leci kino, a holo-wystawa świeci nad podwórzem. Przed chwilą ktoś zostawił na murku puszki farby i zwinięty plakat koncertu, który odbył się wczoraj.

## Klimat
- Światło: latarnie Peowiaków (T-297: po jednej stronie ulicy), w grze brak oświetlenia samego placu przed wejściem i dziedzińców; docelowo ostre światło sceny wieczorem, projektor kina, neon „Apollo” (OSM n8841437635) i holo-afisze.
- Dźwięk: muzyka grajków ze źródła (ADR-0013), brzęk puszek farby, oklaski widzów, szum projektora; nocą cisza i kroki po kostce. W grze brak.
- Zapach: farba w sprayu, kawa z Centralnej, mokra kostka.
- Kontrast: stary gmach z grubymi murami i dziedzińcami obok taniej elektroniki ulicznych artystów (wzmacniacz na wózku, rzutnik z odzysku, holo z drugiej ręki); miasto, które oddaje ulicy jedną ścianę.
- Ruch: tłum Krakowskiego Przedmieścia (`krakowskie-0-0`), po ADR-0111 statyści przy scenie według programu dnia.

## Przeznaczenie
- Miejsce bez zadań (decyzja 29.11: bez nowych zadań). Drobne gesty: datek dla grajka albo sztukmistrza (mała reputacja u mieszkańców), bilet na seans kina plenerowego (ADR-0111 §4).
- Program dnia (ADR-0111 §3): rano mural w toku i próba tancerzy, po południu grajkowie i sztukmistrz z widzami, wieczorem kino plenerowe na ścianie i holo-wystawa, nocą pusto.
- Wejścia: od Peowiaków (adres; dokładne wejście do ustalenia na ortofoto PZGiK), od Placu Lecha Kaczyńskiego (trawnik do zachodniej ściany, `ck-zachod-trawnik`), od parkingu na południu.
- Osłony: murki oporowe (w891741213, w891741221, w891741222), ściany ogrodów (w746170659–w746170661), wiata na odpady (w1150964903).

## Topografia
- Prawdziwe miejsce: bryła r1071050 z trzema dziedzińcami; obok Miejska Biblioteka Publiczna Filia nr 2 (n2978730853, (−158,5; −248), w gmachu), kawiarnia Centralna (n7276096080, (−133,5; −212,3)), Pomnik Matki Sybiraczki (n2991977134, (−162,2; −203)), ogrody `leisure=garden` (w746170662–w746170665), mozaika „harmonoise” (n14292748747, (−157,5; −152)), instalacja „Monocykl” (n5329800151, (−74,2; −191,4), wzdłuż drogi do deptaka), kapliczka Jezus Frasobliwy (n833350789, (−102,6; −190,9)).
- Zgodne: obrys gmachu i dziedzińców, nawierzchnie wokół zachodniego i południowego skrzydła z ortofoto (T-243, `corrections-ck.ts`), pomnik, kawiarnia, biblioteka.
- Odstępstwa:
  - neon „Apollo” (Joanna Dudoń, 2021, OSM n8841437635, ok. (−121,1; −281,1) przy południowej stronie gmachu) nie trafił do punktów gry (`sights` komórki): do sprawdzenia przez kuratora, czy leży poza komórką, czy odpadł przy imporcie (cudzysłów w nazwie);
  - wysokość gmachu tylko z `building:levels=2`; rzeczywista bryła wyższa (do sprawdzenia w LoD2, T-071);
  - brak oświetlenia placu i dziedzińców (T-293: Peowiaków 93 m `lit=yes` dalej niż 30 m od latarni).

## Inwentarz docelowy
Architektura:
- fasada od Peowiaków z wejściem, dziedzińce z przejściami, mur i schody ogrodów (mapa, OSM);
- scena przed wejściem: podest z desek i palet, rama na reflektory (Blender `tools/blender/rooms/centrum_kultury.py`).
Duże obiekty:
- rusztowanie z muralem w toku (połowa ściany zamalowana, połowa szkic), drabina, wiadra farby;
- ekran kina: biała płachta na ścianie albo goła ściana, projektor na wózku, leżaki i skrzynki na widowni;
- holo-wystawa: trzy projektory na trójnogach nad dziedzińcem, obraz przycięty do swojego pola;
- linka sztukmistrza między dwoma słupami (tylko po południu), wózek grajka ze wzmacniaczem;
- modele gry: ławki, kosze, stojak rowerowy, latarnie (meble uliczne), neon „Apollo” jako model gry.
Drobiazg w skupiskach:
- przy rusztowaniu: puszki spray, taśma malarska, kubki z pędzlami, folia na ziemi z plamami;
- przy scenie: kable w taśmie, futerał na instrument z kilkoma kredytami, kreda na kostce (napisy, rysunek linoskoczka);
- na murkach: plakaty i holo-afisze (różne daty, część zerwana), zostawiony program koncertu.
Światło (60-30-10): baza z latarń ulicy i okien gmachu, scena ostrym ciepłym białym wieczorem, akcenty neonu „Apollo” i holo; bez światła znikąd, lampy przycięte do placu.
Frakcja: ulica (artyści, mieszkańcy), bez korporacji i gangów; dźwięk ze źródła.

## Inwentarz gry
Do uzupełnienia `pnpm rooms:write` po etapach 2 i 3 ADR-0111.
