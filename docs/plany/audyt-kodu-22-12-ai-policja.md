# Audyt kodu Seki Senshi: AI i policja, 22.12 (main 021e05fd027a64ab76e6c73906a0825cef956b21, tylko odczyt)

## Podsumowanie
Nowych znalezisk: 9 (S1: 0, S2: 0, S3: 3, S4: 6). Sondą potwierdzone są A1, A2, A3 i A4, ślad w kodzie mają A5, A6, A8 i część A7, prawdopodobne są A9 i reszta A7.
Wspólna klasa trzech najważniejszych: stan bez wyjścia. Znacznik postaci (`ai.victim`, `ai.lastKnown`, `interactable` z `ai.crime`) zakłada jeden system, a po nieudanym końcu nikt go nie zdejmuje.
Druga klasa: dwie funkcje inaczej odpowiadają na to samo pytanie (czy załoga siedzi w aucie, czy policjant stoi na nogach): A4, A5, A8.
Flagi pościgu (dołączenie, PIT, blokada, zatrzymanie, wóz obławy), pula tokenów ataku, stany osłony, kolejność po id i dzielenie przez odległość zero sprawdzone w czytaniu: bez błędów.
Pierwsze do naprawy: A1, potem A2 i A3. Każda poprawka to kilka linii.

## Tabela
| ID | Waga | Pewność | Gdzie (packages/sim/src) | Co |
|---|---|---|---|---|
| A1 | S3 | sonda | systems/ai/ganger-perception.ts:153, world/street.ts:57, world/domain-ops.ts:184 | po przegranej ochronie Oyajiego fala Hebi na zawsze „walczy”: nie odpuszcza graczki, a strzały przy niej nie są przestępstwem |
| A2 | S3 | sonda (mur wstawiony w teście) | systems/ai/ganger-perception.ts:161-169 | strażnik z tropem, do którego nie ma drogi, zostaje podejrzliwy na zawsze |
| A3 | S3 | sonda | world/micro-events.ts:67 (close) | gang dalej proponuje robotę przy przestępstwie, które się skończyło |
| A4 | S4 | sonda | world/police-crew.ts (standing, stepCrewActs) | policjant chwycony przy drzwiach radiowozu znika graczce z rąk |
| A5 | S4 | ślad | systems/police-shots.ts:43 | strzał w radiowóz z załogą w środku (etap engage) nie jest napaścią i nie ma świadka |
| A6 | S4 | ślad | systems/crime-system.ts:354,357 | przy trzymanym skanerze pościg wygasa w czasie rzeczywistym, a ścigający zwalniają |
| A7 | S4 | ślad / prawdopodobne | systems/ai/body-watch-system.ts (near, finderOf) | znalazca ciała budzi je przez strop; znalazca bez drogi blokuje ciało dla innych |
| A8 | S4 | ślad | systems/police-call-system.ts:320-335 | radiowóz z zabitą załogą zawrócony do pościgu wypuszcza dwóch nowych strażników |
| A9 | S4 | prawdopodobne | systems/police-patrol-system.ts:91,93 | patrol bez drogi do graczki liczy A* od nowa w każdym kroku |

## Szczegóły
**A1.** Fala zlecenia „ochrona” dostaje `ai.victim = "oyaji"`. Po śmierci Oyajiego zlecenie przepada (`failContract`), ale ludzie zostają na miejscu z tym polem. Zdejmują je tylko crime-assist i micro-events. Skutki:
1. `isEngaged` jest prawdą na stałe, więc każdy strzał graczki w 30 m od nich liczy się jako walka. Sonda: strzał obok fali daje 0 przestępstw, ten sam strzał po usunięciu `ai.victim` daje 1.
2. `track` ma warunek `!ai.victim`, więc raz zaalarmowani nigdy nie odpuszczają. Sonda (graczka znika 74 m dalej): z polem wszyscy czterej alarmowani do końca, po 45 s stoją przy niej; bez pola odpuszczają przed 30. sekundą.

Obalanie: po odejściu na tyle daleko, że chunk zaśnie, `sleepPinned` ich uspokaja, ale `ai.victim` wraca z szablonu. Pole na żywej ofierze jest zamierzone, błędem jest dopiero po jej śmierci. Tą samą drogą idzie zasadzka eskorty po śmierci Miki (z kodu, bez sondy). Poprawka: w `isEngaged` i `track` liczyć `ai.victim` tylko, gdy ofiara żyje, albo zdejmować pole w `failContract`. AI / NPC (kontrakt: Simulation).

**A2.** Niezaalarmowany z `lastKnown` traci trop tylko po dojściu na 1,5 m i 6 s szukania. Limit 20 s (`GIVE_UP`) dotyczy samych zaalarmowanych. Gdy drogi nie ma, `pursueTo` odsyła go na posterunek (`backToPost`) i tam stoi z tropem bez końca. Sonda: odgłos biegu za murem 6 m od strażnika, graczka odchodzi na 90 m; po 180 s trop nadal jest, `search` 0, strażnik na posterunku. Ten sam układ bez muru: trop znika przed 15. sekundą. W grze: strażnik nie wraca na trasę ani plan dnia, pokazuje się jako podejrzliwy, zapis to utrwala. Źródła tropu: krok lub lądowanie za ścianą, kamera, hak rozpraszający, znalezione ciało. Obalanie: strażnik widzi i słyszy dalej, nowy osiągalny trop go odblokuje, a sen chunku czyści stan, więc nie S2. G-935 opisuje jeden przypadek (P2 na galerii W-3) i tłumaczy go piętrem; ta przyczyna jest szersza. Poprawka: limit czasu drogi do tropu, potem `search`. AI / NPC.

**A3.** `close()` z wynikiem "failed" zdejmuje klucz i `ai.victim`, zostawia `interactable` („Got a minute?”) i `ai.crime`. Sonda (kradzież drona i porwanie, nikt nie przeszkodził): po końcu zdarzenia lider ma podpowiedź, rozmowa `crime_assist_<rodzaj>` się otwiera, a przyjęcie nic nie robi. Do tego lidera nie da się obezwładnić (`takedownDistance` pomija rozmówców), a zranienie kogokolwiek z nich nie jest napaścią (`noteViolence` pomija `ai.crime`; z kodu). Po wyniku "assisted" też zostaje `ai.crime`. Znika dopiero z chunkiem. Poprawka: w `close()` zdjąć oba. Simulation.

**A4.** `standing()` w police-crew nie sprawdza `incapacitated`, a wybór celu chwytu nie wyklucza strażnika w klipie wsiadania. Klip leci dalej i na końcu usuwa encję. Sonda (ziarna 9 i 17): chwyt 0,47 m od drzwi, wynik `TakedownBroken: gone`, 2 z 2; kontrola 1,44 m od drzwi: chwyt kończy się normalnie, 2 z 2. Poprawka: trzymany przerywa klip i zostaje poza autem, albo nie jest celem, gdy `atCarDoor`. Simulation z AI.

**A5.** `policeCarsOf` uznaje każde `engage` bez wysiadłych za auto z martwą załogą (tak mówi komentarz). Od etapu 6b załoga zostaje w środku, gdy graczka jedzie (`next` w police-call-system, `crewToHer`), a `crewedUnits` i window-gunner liczą ją jako obecną. Strzał z auta w taki radiowóz: brak raportu napaści, a drive-by nie ma świadka z trafionego auta. Heat i tak rośnie (`policeShot`). Poprawka: jedna wspólna funkcja „załoga w środku”. Razem z G-1391. Simulation.

**A6.** `runCalls` i `runCameras` w tym samym systemie dostają czas świata, `tickHeat` i `runReinforcements` zwykłe `ctx.dt`. Skaner można trzymać bez limitu (skala 0,6), więc szukanie wygasa w stosunku do ruchu ścigających ok. 1,7 raza szybciej. ADR-0029 mówi, że skaner zwalnia świat. Ta sama rozbieżność: `routePose(ctx.tick * ctx.dt)` w ganger-ai-system (punkt trasy ucieka zwolnionemu strażnikowi), faza strzału w window-gunner, sekundy ostrzeżeń w police-armed i police-stop. Klasa G-1863, inne miejsca. Poprawka: czas świata w heat i posiłkach, a dla reszty decyzja. Simulation.

**A7.** `near()` mierzy 2 m tylko w poziomie. Strażnik, który widzi ciało z galerii nad nim, budzi je z góry (prawdopodobne, zależy od miejsca). Osobno: znalazca, który nie ma drogi do ciała, zostaje nim, dopóki jest wolny, i nikt inny nie podchodzi (ślad; `keepsFloor` omija to tylko dla kierownika W-3). Poprawka: próg wysokości w `near()` i limit czasu znalazcy. AI / NPC.

**A8.** Po `remount` `crewIn` wyrzuca leżących, `crew` jest puste, a `recall` może wysłać auto z powrotem. Na `dismount` `crewOut` tworzy pełną nową załogę. Zabici przy aucie policjanci „odradzają się” z tego samego radiowozu, także gdy zginął jeden z dwóch. Rozszerza G-1391. Poprawka: jednostka pamięta stan załogi; pusta nie wraca do pościgu. Simulation.

**A9.** `joinHunt` i `watchRoad` (przez `stopHer`) wołają `nearestPatrol` w każdym kroku dla patrolu, który ją widzi. Gdy drogi nie ma (sytuacja z G-1394), wyszukiwanie powtarza się 60 razy na sekundę bez odstępu. Koszt niezmierzony; wyszukiwanie jest ucięte kosztem. Poprawka: odstęp ponowienia. Simulation.

## Znane, nie liczone
G-1391 (pusty radiowóz jako obsadzony), G-1394, G-1863, G-935, G-1375, G-1452, G-1802, G-1873. Do G-1873: droga o długości 0 może prawdopodobnie powstać także w `recall` (etap respond, gdy cel leży tam, gdzie stoi jednostka), więc dopuszczenie zera tylko w `return` może nie wystarczyć; lepiej nie tworzyć takiej drogi. Bez sondy.

## Poza zakresem
Brak nowych znalezisk poza sekcją.

## Przejrzane
sim/src/systems/ai: ganger-ai-system, ganger-perception, ganger-walk, ganger-tokens, ganger-cover, ganger-fight, ganger-tree, ganger-tactic, ganger-restraint, ganger-hearing, fire-discipline, weather-sight, weather-hearing, disguise-sight, window-gunner, body-watch-system, sniper-ai-system, escort-ai-system, civilian-ai-system, civilian-tree, crowd-walk, passerby-walk, chase-plan, chase-detour, nav-field, nav-share, nav-memo, nav-walls, steering, straight-walk, route, deck-landing, flee-map, flee-pursuit, flee-descent.
sim/src/systems: police-call, police-answer, police-armed, police-shots, police-stop, police-sight, police-patrol, tessen-hunt, crime-system, crime-report, gang-witness, civilian-witness, takedown, contract, contract-plan, contract-layer, combat, melee, weapon, territory, scout-drone, sabotage-witness; ability i interaction w części.
sim/src/world: wszystkie police-*, tessen-squad, reckless, crime-assist, crime-scenes, micro-events, street-crimes, street, chunk-unload, plan-swap, takedown, scout-drones, reinforcements, enforcer, disguise, actor-spawner, vehicle/police-car; factory, bodies, activity, contract-templates, domain-ops i streaming w części.
core/src/crime: heat, rules, patrol. content/police-reach w części.

## Nie przejrzane
systems/ai/nav-raster (rasteryzacja, 457 linii); content/police-reach od beatsOf w dół; content frakcji i tabele wrogów; vehicle/strike (potrącenia); stage-, street-scenes; interaction-system po wyborze celu.
Bez pełnych testów, bez e2e, bez gry w przeglądarce. Kosztu sond ścieżek i A* nie mierzyłem (A9). Zapisu i wczytania w każdym etapie policji nie sondowałem, tylko czytałem police-save.
Sondy i logi: katalog sondy/ obok (audyt-ai: A1, A2, A3; audyt-ai2: A1 i kontrola A4; audyt-ai3: A4). W teście A2 mur jest dostawiony, miejsca w mieście nie wskazałem.
Pierwsze uruchomienie audyt-ai kończyło część A1 niejednoznacznie (oba warianty alarmowane 60 s, graczka 45 m dalej w zasięgu); rozstrzygnęła ją sonda audyt-ai2.
