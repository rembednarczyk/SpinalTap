# ADR-0112: Pogoda: krzywe pogody z zegara gry, klimat Lublina z deszczem ok. 25–30% czasu

Status: Przyjęty (29.11, decyzja użytkownika z 29.11 wieczorem). Dotyczy ADR-0010 (czas gry), ADR-0013 (dźwięk), ADR-0030 (efekty nad klatką), ADR-0046 (budżety).

## Kontekst

Zgłoszenie użytkownika z 29.11: „deszcz pada w grze bardzo często, powinny być też inne pogody”. Stan main: pogody nie ma. `packages/engine/src/renderer/screen-fx.ts` tworzy deszcz (`effects/rain.ts`, 2600 cząstek, rozbryzgi) przy starcie i wyłącza go tylko pod dachem (`setIndoor`). Szum deszczu w `audio/ambience.ts` gra stale. Mokre nawierzchnie i kałuże są częścią wyglądu miasta (`mapcity`), a nie stanem świata.

Decyzja użytkownika z pytania: „Klimat Lublina”. Pogoda zmienia się co kilka godzin gry, jak w realnym klimacie z cyberpunkową nutą: pogodnie, pochmurno, mżawka, deszcz, ulewa z burzą, mgła i smog. Deszcz w sumie ok. 25–30% czasu: więcej niż w prawdziwym Lublinie, bo neon w deszczu to klimat gry. Mokre ulice schną po deszczu.

## Wzorce

- **Szum wartości w czasie** (value noise: gładkie krzywe losowe próbkowane z zegara, jak gry wyprowadzają pogodę i wiatr z czasu): po jednej krzywej na kanał (zachmurzenie, opad, mgła poranna, smog), stan odczytany progami. Pierwszy szkic zakładał łańcuch Markowa stanów (WGEN, C. W. Richardson, 1981: opad jako łańcuch Markowa); jako czysta funkcja zegara wymagałby przejścia od pierwszej doby albo zrywałby ciągłość o północy. Krzywe liczą się w stałym czasie, zmieniają się w sposób ciągły (deszcz rośnie z mżawki pod chmurami, ulewa tylko z deszczu), a wczytana gra odtwarza je bez zmiany schematu zapisu, jak sloty przechodniów w ADR-0040.
- **Wilgotność jako stan ciągły** (wetness, np. w silnikach z mokrymi nawierzchniami): poziom 0–1 rośnie w deszczu i opada po nim z czasem schnięcia, więc kałuże i połysk nie znikają z ostatnią kroplą.

## Decyzja

1. **Stan pogody w `core`** (`world/weather.ts`): `WeatherId` = `clear`, `overcast`, `drizzle`, `rain`, `storm`, `fog`, `smog`. Funkcja `weatherAt(seed, clock)` zwraca stan i ciągłe kanały 0–1: zachmurzenie, siłę opadu, gęstość mgły i smogu oraz `wetness` (najsilniejszy opad ostatnich 4 godzin gry, gasnący z czasem schnięcia 1,5 h). Bez `Math.random` i `Date.now`; losowość z ziarna przez `mulberry32`. Renderer płynnie przechodzi po kanałach, a stan służy dźwiękowi i HUD.
2. **Klimat.** Progi krzywych dobrane tak, żeby w długim przebiegu udział czasu wynosił w przybliżeniu: pogodnie 26%, pochmurno 23%, mżawka 8%, deszcz 15%, ulewa z burzą 5%, mgła 9% (tylko w godzinach 3–11), smog 12%. Opad razem ok. 28%. Stan trwa średnio ponad godzinę gry. Test `packages/core/test/weather.test.ts` liczy udziały na 60 dobach i czterech ziarnach, pilnuje przedziałów, przejść (bez deszczu z pogodnego nieba, burza tylko z deszczu), mgły rano i schnięcia ulic.
3. **Sim** czyta pogodę tylko tam, gdzie zmienia rozgrywkę: na start nigdzie. Później, na przykład zasięg wzroku strażników we mgle albo przechodnie pod daszkami w ulewie, osobnymi PR-ami.
4. **Engine i app.** App podaje rendererowi i dźwiękowi pogodę z zegara (`RenderPort.setWeather?` i `AudioPort.setWeather?`: stan i kanały). Każdy kanał zmienia się w sposób ciągły, około 0,1 na minutę gry i nie więcej niż 0,12 (pomiar weryfikatora #1190: 365 dób, kilka minut rocznie do 0,11) (rampy zamiast progów: mgła wchodzi między 3:00 a 4:00 i schodzi między 10:00 a 11:00, mgła i smog rzedną, gdy zaczyna się mżawka), więc renderer idzie za nimi bez osobnego przejścia. Renderer steruje:
   - deszczem (gęstość cząstek, rozbryzgi, kierunek od wiatru; zero przy pogodnie, mgle i smogu);
   - mgłą i smogiem (gęstość i barwa mgły sceny, smog żółtawo-brudny);
   - niebem i światłem (zachmurzenie, błyski przy burzy);
   - wilgotnością nawierzchni (połysk i kałuże z `wetness`).
   Audio: deszcz, ulewa i grzmot ze stanu, wiatr przy burzy. Budżet rysowania bez wzrostu: bramką są wywołania rysowania i aktywne siatki (ADR-0046).
5. **Migawki.** Migawka NPR i ujęcia perf ustawiają pogodę jawnie (dziś deszcz), więc istniejące migawki się nie zmieniają. Opcja w debugu do wymuszenia pogody.
6. **Kolejność.** Etap 1: `core` z testem klimatu. Etap 2: renderer i audio (deszcz, mgła, smog, wilgotność) z migawką na każdą pogodę. Etap 3: wpływ na rozgrywkę, każdy osobno. Każdy etap osobnym PR-em, zmiany renderera osobno od symulacji.

## Skutki

- Złoty hash podłogi testowej bez zmian, dopóki sim nie czyta pogody.
- Zapis bez zmian: pogoda wynika z ziarna i zegara.
- Kilka migawek na pogodę kosztuje czas e2e; liczymy je w jednym specu.

## Etap 3: kolejność (decyzja użytkownika 2.12)

Pierwszy wpływ na rozgrywkę: mgła i smog skracają zasięg wzroku strażników i gangerów (wybór „Mgła skraca wzrok”). `sim` czyta kanały pogody z `weatherAt(seed, clock)` (`core`) przy liczeniu zasięgu wzroku (`ganger-perception.ts`, `sightOf`), z płynnym przejściem według gęstości mgły i smogu. Osobny PR z testem (ten sam strażnik widzi gracza z danej odległości przy pogodnie i nie widzi we mgle), z pomiarem wpływu na sceny skradania i z jawną zmianą złotego hasha, jeśli reguła go rusza. Kolejne do wyboru później: ulewa tłumi kroki (słuch), przechodnie chowają się w ulewie, śliska jezdnia.

**Mgła skraca wzrok (2.12).** `packages/sim/src/systems/ai/weather-sight.ts`: zasięg wzroku (zasięg frakcji z `sightLine`, w skanerach i u świadków przestępstw) razy `sightShareIn(fog, smog)` = 1 − 0,5 · mgła − 0,3 · smog, nie mniej niż 0,4; bliski zasięg (`near`) bez zmian. Pogoda czytana raz na krok z `weatherAt(seed, clock)`. Wzorzec: modyfikator widoczności w percepcji AI jak w grach skradankowych (Thief, Splinter Cell): jeden mnożnik zasięgu wykrycia. Złoty hash podłogi `acdbc903` → `ad166038`: podłoga (ziarno 1234) startuje o 21:00 w smogu 0,36 (wzrok 89%).

**Drugi wpływ: ulewa tłumi kroki (decyzja użytkownika 3.12).** Opad (kanał siły opadu z `weatherAt`) zmniejsza promień, w którym wrogowie słyszą kroki i lądowanie gracza (`hearNoise` w `ganger-hearing.ts`), drugim mnożnikiem obok `noiseScale` perka „Cichy krok” (ADR-0059), np. ulewa ×0,5, mżawka ×0,85; hałas broni bez zmian. Wzorzec jak przy mgle: modyfikator percepcji AI od otoczenia (w skradankach typu Thief hałas kroków zależy od nawierzchni i dźwięku tła). Powód wyboru: opad trwa ok. 28% czasu o każdej porze, a mgła tylko w godzinach 3–11 (pomiar walk aktu I 3.12: mgła 0 w chwili każdej walki). Osobny PR z testem (ten sam krok słyszany przy pogodnie, niesłyszany w ulewie) i jawną zmianą złotego hasha, jeśli reguła go rusza.

**Stan 3.12: drugi wpływ zrobiony.** `packages/sim/src/systems/ai/weather-hearing.ts`: promień słyszenia kroków, sprintu i lądowania gracza (`hearNoise`) razy `hearingShareIn(rain)` = 1 − 0,5 · √opad z kanału `rain` z `weatherAt`, czytany raz na krok: mżawka (0,1) ×0,84, deszcz (0,45) ×0,66, ulewa (0,85) ×0,54, najsilniejsza ×0,5. Pierwiastek, bo szum deszczu jest głośny długo przed ulewą. Strzały i ciosy (`alertNearbyGangers`, `alertRadius` broni) bez zmian. Wzorzec: maskowanie hałasu gracza hałasem otoczenia (Thief, Splinter Cell), u nas jeden mnożnik promienia bez propagacji dźwięku. Złoty hash podłogi bez zmian (podłoga zaczyna w smogu, bez opadu). Walki W-3 (korytarz S, mediana zdrowia 0,639) i trasa T1 (ziarna 77 i 2) bez zmian, bajt w bajt. Sceny testów słuchu ADR-0069 przypięte do suchej 17:00 ziarna 7, bo o 21:00 pada mżawka. Kolejne do wyboru: przechodnie chowają się w ulewie, śliska jezdnia.

**Stan 17.12: trzeci wpływ zrobiony, mniej ludzi w deszczu (decyzja użytkownika 16.12).** `hidesFromRain` w `packages/sim/src/world/crowd.ts`: każdy mieszkaniec tłumu (ADR-0041) ma z ziarna próg `shelter` (0–1, osobny strumień `crowd-shelter`); kto stoi pod gołym niebem bez parasola, schodzi z ulicy, gdy kanał `rain` z `weatherAt` przekroczy jego próg. Chowa się taki ułamek ludzi bez parasola, jaki jest opad (mżawka ok. 10%, deszcz ok. 45%, ulewa ok. 85%); parasole (35%) i stojący w środku zostają, więc w ulewie na ulicy zostaje ok. 45% tłumu. Tłum odchodzi i wraca jak przy zmianie godziny (`crowd-system.ts`: przy spojrzeniu co 15 kroków, nigdy na oczach gracza). Pogoda kroku czytana raz dla wszystkich reguł (`world/step-weather.ts`, `stepWeather`). Wzorzec: pogoda w gęstości przechodniów otwartego świata (GTA V). Pomiar (deptak `krakowskie-2-0`, gęstość high, 22:00): ziarno 4 32 → 18 w ulewie 0,71, ziarno 6 32 → 19 (0,80), ziarno 7 32 → 22 (0,71). Złoty hash podłogi bez zmian (podłoga bez tłumu), zapis bez zmian (tłum nie jest zapisywany). Przechodnie tła z rutyną (ADR-0040) bez zmian. Następny: burza zakłóca hakowanie.
