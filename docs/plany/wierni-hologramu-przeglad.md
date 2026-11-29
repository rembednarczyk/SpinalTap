# Przegląd topografii: „Wierni hologramu” (feat/wierni-hologramu @ 723d0f43)

Kurator topografii, 29.11. Zakres: rozstawienie postaci zadania pobocznego na Placu po Farze i na Zamkowej, karta `docs/lokacje/plac-po-farze.md`, skan. Kodu nie zmieniałem.

**Werdykt: ZGODNE Z UWAGAMI.** Na Placu po Farze wszystkie miejsca leżą w fundamentach fary tam, gdzie są w OSM i na ortofoto. Postacie stoją na płycie T-347, ich odstęp od murków i filarów wynosi co najmniej 0,86 m. Teren, murki i bariery się nie zmieniają. Kurosawa stoi na pasie schodów w56965515, na górnym podeście na wiadukcie Zamkowej, a karta podaje kilka miejsc nieściśle. Obie sprawy dotyczą dokumentu i jednej liczby, nowego odstępstwa od Lublina nie ma.

## Narzędzia i dane
- `pnpm topo:review` (`origin/main` 31978183 → HEAD): zmieniony 1 plik mapy (`schedules.ts`, +3 linie); `orto:diff`: nawierzchnia 0 m², teren 0 punktów, pomosty bez zmian (19); `scan:diff`: suma 4748 → 4748, żaden klucz nie przybył ani nie ubył; `hashes:check`: zgodne.
- Ortofoto PZGiK 2025-04 (HighResolution, arkusz M-34-34-A-c-2-1, 12.04.2025), pobrane przez `tools/orto/src/fetch.ts --bbox` do scratchpadu, z nakładką linii OSM i miejsc postaci: `topo-wierni-probe/topo-fara-0-0-overlay.png` i `topo-zamkowa-0-0-overlay.png`.
- Sondy (vitest w scratchpadzie) na danych gałęzi: odległość od lic barier (`distanceToBarrier`), `groundY` w siatce 3 × 3 m, `surfacesAt`, `onRoad`, meble i bryły do 4–5 m, łańcuchy dróg; ruch czuwania co 0,01 s; zgodność barier fary z liniami OSM; wszystkie stopy rozkładów w mieście.
- Test autora `packages/sim/test/faithful-hologram.test.ts`: 43/43 zielone.
- Zrzuty z gry (noc 22:00, modele, `SHOT_JUMP` z flagami): nie powstały. Dwie próby skończyły się tym, że ekran tytułowy nie był gotowy po 60 s (`waitForGame`), przy obciążeniu maszyny 6,7–8,9 i bez błędów na stronie. Limitu nie podnosiłem.

## 1. Fara: miejsca wobec fundamentów
Bariery fary w grze leżą na liniach OSM (r18507552, r18507551, w1348806697/700/701/702/706/707/708). 222 odcinki są nie dalej niż 5 mm od linii. Przerwy są tylko w klinie kaplicy SW na Archidiakońskiej (T-347) i na ok. 10 m r18507552 poza nawą. Na ortofoto 2025-04 obrys fundamentów zgadza się z ceglanymi polami kaplic i z jasną płytą nawy (nakładka). Kościół jest orientowany: prezbiterium z absydą leży na wschodzie (x 681–692,3, z 38,4–46,4). Łuk tęczowy tworzą w1348806702 i odcinek r18507552 (x 675,8–681,3, prześwit z 39,4–44,8). Nawa leży między rzędami filarów, wieża stoi na czterech filarach (659,8–666,3 × 38,2–46,6, `FARA_TOWER`).

Odległość od najbliższego lica muru lub filara w grze, wysokość i miejsce w kościele:
- Setsuko nocą (684,5; 42,4): 3,69 m, y −3,60, w prezbiterium. Zgodne.
- Setsuko za dnia (662,6; 40,2): 1,03 m, przy filarze SW wieży (krzyż r18507551). Zgodne.
- Setsuko, punkt drogi (666,0; 42,4): 2,91 m.
- Nao nocą (674,2; 41,4): 2,42 m, w nawie, 1,9 m od projektora.
- Nao za dnia (664,6; 44,6): 0,96 m. Najbliżej ma filar **NE** wieży (w1348806706), a filar NW (w1348806708) jest od niej o 2,6 m i więcej. Opis „u północno-zachodniego filara” w karcie i w komentarzu `naoDay` jest nieścisły.
- Nao na tarasie (686,5; 28,8): 2,46 m od południowego muru aneksu. y −3,319 to NMT (2,5 m poza pierścieniem płyty, za przejściem 1,5 m). Do modelu fary z brązu (683,5; 27,2) ma 3,4 m, do osi chodnika Plac Po Farze 1,6 m (`surfacesAt` daje tylko `square`).
- Projektor (676,0; 42,3): 3,04 m, w zachodnim wylocie łuku tęczowego.
- Czuwanie nocą: (672,6; 44,4) 1,09 m, (674,8; 43,8) 2,02 m, (677,2; 40,4) 1,16 m, (676,8; 44,0) 1,28 m. Dwie z czterech osób stoją **w prześwicie** łuku (x 676,8–677,2), a nie przed nim. Między nimi a projektorem zostają przejścia ok. 1,1 i 0,95 m.
- Czuwanie za dnia: (667,0; 44,4) 0,86 m, (669,6; 43,6) 1,93 m, (667,0; 40,4) 1,25 m, (669,6; 40,0) 1,17 m. Osoby przy x 667,0 siedzą między wschodnimi filarami wieży, a przy x 669,6 w pierwszym przęśle nawy (x 667,6–670,4). „Zachodnie przęsło” z karty to przęsło pod wieżą, gdzie za dnia siedzą Setsuko i Nao.

Płyta i G-1003: każde miejsce ma y = `groundY`, a w siatce 3 × 3 m wokół każdego miejsca na płycie wysokość wynosi −3,60 m. Żadna postać nie stoi w powietrzu, w murku, w filarze ani w budynku. Do 5 m od miejsc w nawie nie ma brył ani mebli. Drogi trzymają ≥ 0,45 m od lic murów (test autora). Bramy fundamentów zostają wolne: portal zachodni (z 41,3–43,7) i drzwi południowe (x 668,1–669,3). Setsuko i Nao za dnia siedzą 2,1–2,3 m od osi portalu.

Siedzenie: przy `sit` renderer daje postaci taboret (`propsOf` w `activity-poses.ts`), więc siedzący nie wiszą w powietrzu. Murki fundamentów mają 0,5 m, czyli wysokość siedziska. Karta („w dzień ludzie przysiadają na murkach”) i zasady §8 (modele gry przed własnymi pudełkami) przemawiają za siedzeniem czuwania na murkach. To uwaga na później, bo dziś siedziska na barierach nie ma.

Ruch (sonda co 0,01 s, prędkość czuwania 0,96 m/s):
- Droga Setsuko z prezbiterium do wieży biegnie po z = 42,4 i mija środek projektora o **0,1 m**. Dziś projektor nie ma bryły. Z bryłą w PR renderera Setsuko by w nią weszła.
- O 3:00 faithful-3 i faithful-4 zbliżają się do 0,52 m (środki ciał). O 21:00 faithful-4 mija stojącą już faithful-2 w odległości 0,8 m. AI rozpycha postacie przez zwykłe kolizje (`schedule-system.ts`), ale gracz zobaczy przepychankę przy łuku.

## 2. Kurosawa na Zamkowej (736,5; 163,5; y −13,52)
- Miejsce leży na wiadukcie Zamkowej w232362907 (`bridge=viaduct`, `layer=1`, pomost −13,5), ok. 20 m na NE od Bramy Grodzkiej (narożnik w232362876 (723,9; 144,5)), 2,1 m na NW od osi. „Pod Bramą Grodzką” nie jest trafne. Bramy postać nie blokuje.
- Zamkowa jest tu deptakiem (`highway=pedestrian`) bez jezdni. `onRoad` daje false. Łańcuch dostaw Grodzka–Zamkowa kończy się w (736,0; 160,0), 3,5 m od postaci, poza tym nie ma tu pasa ruchu.
- Postać stoi jednak na pasie **schodów** w56965515 (`surfacesAt` = `cobble,steps`), na górnym podeście (bieg 3, T-131, T-147, płasko na pomoście), 1,52 m od osi biegu 3. Od szczytu biegu 2, czyli wejścia do studni schodów (734,1; 163,9), dzieli ją 2,4 m, a od narożnika wnęki bez balustrady (T-147, spadek 1,74 m) ok. 1,6 m. Przejścia nie zamyka, bo od osi zostaje ok. 1 m. Stoi jednak w drodze pieszych z wiaduktu na Podwale.
- Murki OSM przy niej (w294098689 1,14 m, w294098691 1,25 m, balustrada wiaduktu) w grze nie stoją, bo cięcie przy schodach i T-234 to stara sprawa. Najbliższa bariera w grze jest 11 m dalej.
- Propozycja: przesunąć Kurosawę o ok. 2,5 m na NE wzdłuż balustrady, do (738,0; 165,0). Jest tam sam bruk na pomoście (−13,5), 2,06 m od osi, 4 m i więcej od schodów, a warunki „poza wzrokiem” z testu nadal są spełnione.
- Na całe miasto (sonda): z 96 stóp rozkładów i miejsc spawnu na gruncie na schodach stoją 3 miejsca: `hebi-panasa-lane-1` (715,0; 101,4), `hebi-panasa-lane-2` (715,0; 98,6), które już są na main, i nowe `kurosawa-zamkowa`. Przy licu bariery bliżej niż 0,45 m nie stoi nikt, na jezdni dwa stare miejsca spawnu (`courier`, `guard` przy (394; −30,6)).

## 3. Karta placu wobec zasad lokacji i T-015
Karta zgadza się z T-015 i T-347. Fundamenty to bariery 0,5 m na płycie −3,6, ruiny `building=ruins` nie wchodzą w zadanie. Zmiana zadania nie rusza murków ani terenu. Rozbieżności:
- „Ludzie zadania stoją … w nawie głównej między dwoma rzędami filarów”: Setsuko nocą stoi w prezbiterium, dwie osoby czuwania w łuku, Setsuko i Nao za dnia pod wieżą, a Nao po zakończeniu na tarasie, poza fundamentami.
- Nao za dnia siedzi przy filarze NE wieży, nie NW. Czuwanie nocą stoi „przed łukiem i w jego prześwicie”, a za dnia „między wschodnimi filarami wieży i w pierwszym przęśle nawy”.
- Kurosawa stoi „na wiadukcie Zamkowej (w232362907), ok. 20 m za Bramą Grodzką, przy zejściu schodami w56965515 na Podwale”. Karta `plac-zamkowy.md` obejmuje wiadukt (x 730–761), a o postaci nie wspomina.
- `## Scenariusz tła`: „nocą plac jest pusty i ciemny” przeczy rozkładom: Setsuko jest tu 20:00–6:00, Nao 18:00–4:00. „Kto tu bywa” i „Klimat / Ruch” ich nie wymieniają. W §17 („Ruch i życie”) można wpisać Setsuko zamiatającą prezbiterium.
- §18 zasad: Plac po Farze jest teraz miejscem postaci fabularnych i punktem zadania, więc wymaga `story(...)` w `tools/rooms/src/locations.ts` i `## Scenariusz` z sześcioma częściami. Nowa sekcja karty pokrywa „Postacie i miejsca” oraz część „Pory i stanu świata” i „Wymagań”. Brak pierwszego kadru, przebiegu czterech kroków i dróg.

## 4. Skan
`scan:diff origin/main`: 0 kluczy nowych, 0 ubyłych, suma 4748 bez zmian. Skan nie mógł jednak tych postaci zobaczyć. Rozkładów dnia nie sprawdza żaden rodzaj, a `plan-prop-under-game` patrzy tylko na miejsca spawnu `GAME_ACTORS` wobec mebli planu. Brak nowych miejsc nic więc nie mówi o rozstawieniu i dlatego oparłem się na sondach powyżej. Nowe rekwizyty nie dochodzą: projektor i znicze są tylko w danych.

## Uwagi
Przed scaleniem:
1. Przesunąć Kurosawę z pasa schodów w56965515, np. do (738,0; 165,0) (`FAITHFUL_SPOTS.kurosawa` w `packages/sim/src/content/faithful-hologram.ts`; test autora przechodzi bez zmian warunków).
2. Poprawić w karcie opisy miejsc z p. 3 (filar NE, łuk, przęsła, wiadukt zamiast „pod Bramą”, Scenariusz tła nocą) i komentarz `naoDay` w `faithful-hologram.ts`. Dopisać Kurosawę w `docs/lokacje/plac-zamkowy.md`.

Po scaleniu:
3. Warunek dla PR renderera z projektorem: bryła projektora (676,0; 42,3) leży na drodze Setsuko (0,1 m). Trzeba dodać punkt drogi albo odsunąć projektor ≥ 0,8 m od z = 42,4. Przejścia w łuku muszą zostać ≥ 0,9 m. Ten PR przechodzi przegląd kuratora (znicze, reklama Kagami).
4. Pary miejsc czuwania dzień–noc ułożyć bez przecięć dróg (dziś 0,52 m o 3:00 i 0,8 m o 21:00).
5. §18: `story` dla `plac-po-farze` i pełny `## Scenariusz`.
6. Nao na tarasie patrzy na wschód (`EAST`), a Zamek leży ok. 41° dalej na północ. Lepiej `facing(naoAfter, Zamek)`, jak przy Kurosawie.
7. Czuwanie za dnia na murkach fundamentów (0,5 m) zamiast na taboretach, gdy bariery dostaną siedziska.

## Polecenia rejestrów (dla orkiestratora)
```
python3 -I tools/rejestry/rej.py t-append T-015 "29.11 (przegląd feat/wierni-hologramu @ 723d0f43, docs/plany/wierni-hologramu-przeglad.md): zadanie poboczne „Wierni hologramu” stawia na płycie T-347 w fundamentach Setsuko, Nao i czuwanie faithful-1..4 (prezbiterium, nawa, łuk tęczowy, przęsło pod wieżą), ≥ 0,86 m od lic murów i filarów, y = groundY; Nao po zakończeniu na tarasie (686,5; 28,8) na NMT. Murki, teren i bariery bez zmian (orto:diff 0, scan:diff 0, bariery fary na liniach OSM do 5 mm). Projektor (676,0; 42,3) i znicze tylko w danych: bryły w PR renderera do przeglądu kuratora."
python3 -I tools/rejestry/rej.py t-append T-147 "29.11 feat/wierni-hologramu: Kurosawa (kurosawa-zamkowa, 736,5; 163,5) stoi na górnym podeście (bieg 3) w56965515, 1,5 m od osi biegu, ok. 1,6 m od narożnika wnęki bez balustrady; przegląd kuratora: przesunąć na bruk wiaduktu, np. (738,0; 165,0)."
```
Jeśli PR wejdzie bez uwagi 1:
```
python3 -I tools/rejestry/rej.py g-new "Kurosawa na wiadukcie Zamkowej stoi na pasie schodów w56965515" --waznosc S4 --zasieg "1 postać zadania pobocznego (kurosawa-zamkowa), wiadukt Zamkowej przy (736,5; 163,5)" --opis "Miejsce kurosawa-zamkowa leży na pasie schodów w56965515 (surfacesAt cobble,steps), na górnym podeście 1,5 m od osi biegu 3, 2,4 m od wejścia do studni schodów i 1,6 m od narożnika wnęki bez balustrady (T-147); stoi w drodze pieszych z wiaduktu na Podwale. Przegląd kuratora 29.11." --status "zgłoszone (29.11, kurator, przegląd feat/wierni-hologramu)" --pakiet packages/sim/src/content --test "żadne miejsce spawnu ani stop rozkładu na gruncie nie ma nawierzchni steps poza znanymi (Hebi na Zaułku Panasa); test faithful-hologram sprawdza !surfacesAt(...).includes('steps')"
```

## Proponowane kontrole skanu
- `figure-on-steps`: miejsce spawnu `GAME_ACTORS` albo stop rozkładu `SCHEDULES` z wariantami na gruncie (|y − groundY| ≤ 0,05) z nawierzchnią `steps`. Baza na tej gałęzi: 3 miejsca (stare-miasto-1-1 (715,0; 101,4) i (715,0; 98,6) `hebi-panasa-lane-1/2`, podzamcze-1-0 (736,5; 163,5) `kurosawa-zamkowa`); na main 2.
- `schedule-stop-at-barrier`: stop rozkładu na gruncie bliżej niż 0,45 m od lica bariery stałej (`distanceToBarrier`). Baza 0 (96 stóp na gruncie ze 152).
- `schedule-walk-through-prop`: odcinek drogi rozkładu bliżej niż 0,45 m od bryły rekwizytu gry. Sprawdzić przy PR renderera z projektorem (dziś 0, bo projektor nie ma bryły).
