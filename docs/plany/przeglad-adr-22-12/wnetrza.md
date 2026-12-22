# Przegląd ADR-ów: wnętrza, interfejs, platforma i proces

Stan kodu: `/home/user/SpinalTap`, odczyty między 89ce3401 (#2007) a 1429e6f0 (#2014), 22.12. Rejestry: `/home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs` (b9ccca96). Tylko odczyt: bez testów, buildów i uruchamiania gry. Liczby oznaczone „propozycja” są moje i nie pochodzą z pomiaru.

Otwarte PR-y w chwili przeglądu: #2017 (okna i HUD), #2016 (0133), #2015 (strażnik), #2013 (0031, strażnik pól), #2010 (H3).

## Kolejność proponowana
1. 0106 etap „drzwi i kondygnacje”, potem znacznik w zapisie (po H1 K2), potem GPS w aucie (po 0133).
2. 0107 etap 4, ikony pada.
3. 0079 etap 3, pomiar na telefonie (wbudowana ścieżka pomiaru, potem 15 minut użytkownika).
4. 0099 z długiem 0098, zaczynając od próby połysku w jednym pokoju.
5. 0057 etap 2 po H1 P1 i P4.
6. 0031 runda 2 idzie swoim torem.
7. Zamknięcia: 0123 (decyzja użytkownika), 0121 (dane do miary są już w dzienniku), 0046 (dług do backlogu), 0098 (do 0099).

## 0098 Karta pomieszczenia i detal z Blendera
- Zrobione: karty wszystkich wnętrz w `docs/pomieszczenia/`, kontrola `tools/rooms/test/cards.test.ts`, detal #891–#905 i #908.
- Zostało (backlog.md:119): szafki nad ladą płytkich sklepów, terminal i kubek przy ladzie, kuchnie i lampiony food hallu, wózek yatai.
- Audyt wierszy kart (grep, liczby przybliżone): dług §12 63, §13 63, §14 11, §15 66, §16 48, §17 54. Wiersz §15 jest dosłownie ten sam w 52 kartach, §17 też w 52: to zadania dla generatora sklepów, a nie dla 52 osobnych kart.
- Wiersz §17 „dźwięk lokalu ze źródła” jest częściowo nieaktualny: dźwięk ze źródła jest w grze od 22.11 (`room-sound-map.ts`, #942). Zostaje ruch sprzedawcy, który należy do ADR-0101.
- Zalecenie: połączyć z 0099.

## 0099 Generator wyposażenia
- Zrobione: etapy 1 (#924), 2 (#925), 3 (#926), 4 częściowo (#934), 5 częściowo (#927, #928, #930, #931, #932), dźwięk z etapu 6 (#942).
- 8 rodzajów zestawów w `packages/core/src/world/room-kits.ts:45`. Bez zestawu: klinika, Koi, kapsuła, Trasa, piwnica W-3, food hall i galeria, P-2. Klinika, Koi i Trasa mają za to własne modele `rd-clinic-*`, `rd-koi-*`, `rd-trasa-*` i sceny ADR-0102 (#973, #974).
- Zostało: kafle i plakat kliniki, boksy i naklejki Koi, gabloty Trasy, wózek serwisowy P-2, fontanna atrium; drobiazg luzem ponad 25% w ok. 30 sklepach (katalog.md); połysk §15.
- Decyzja 20.12 (decyzje.md:475): pominięty w kolejce do nowego projektu połysku.
- Dlaczego pierwsza próba nic nie dała (gałąź `origin/feat/polysk-wilgoc`, 2 commity, 21 linii): zmieniała tylko wąski odblask lampy w materiale zestawu miejskiego. Wnętrza mają najwyżej 4 lampy naraz (`rooms/room-lights.ts`, `ROOM_LAMPS_ON`), a odblask widać tylko pod kątem lustrzanym.
- Co mówi shader: `streetProp` ma `vertexFlags: true` (`presets.ts:99`), a detal wnętrz jest w niego pieczony (`room-detail-models.ts`, `prop-block.ts:83`). Alfa 0,66 (szkło) daje połysk 1,8 przy każdej pogodzie. Alfa 0,5 (mokre) jest mnożona przez `wetness`, więc we wnętrzu schłaby razem z ulicą. Wnętrze ma używać 0,66. Smugi lamp (`lampStreaks`) działają tylko z `WATER_MASK`, czyli na gruncie mapy, w pokojach ich nie ma.
- Projekt do zatwierdzenia: 2–4 miejsca połysku na pokój, zawsze przy wodzie albo pod lampą, jako płaska plama z flagą 0,66 i płaska, jasna smuga odbicia lampy narysowana w tej samej siatce (kolor lampy, alfa 0). Smuga jest geometrią, więc widać ją z każdego kąta. Zero nowych materiałów i wywołań.
- Próba na jednym pokoju (klinika: umywalka i lampa Moriego). Test przyjęcia: zrzut z `tools/shots/room-spots.json` przed i po, różnica 0,5–3% pikseli kadru (propozycja), pasmo 60-30-10 dalej spełnione (`pnpm shots:palette`), wywołania +0. Poniżej 0,5% próba uznana za niewidoczną i §15 zamyka się skreśleniem reguły dla sklepów.
- Budżet trójkątów na pokój: ADR go nie ma. Propozycja: zmierzyć obecne pokoje, przyjąć najcięższy +10% jako limit, osobno `low`.
- Złoty hash: boksy, biurko Moriego i sejf mają bryły, więc zmieniają świat. Drobiazg bez brył nie powinien (nie sprawdzone przebiegiem). Bryły osobnym PR-em ze zgodą na hash.
- Coś nowego: pokoje, które pamiętają. Klinika, Koi i kapsuła dostają po 2–3 warianty drobiazgu zależne od flag fabuły (ślad po rozmowie, znicz, naprawiony sprzęt, puste miejsce). Generator i `rd-*` są gotowe, brakuje warunku na flagę. Kierunek dla użytkownika.

## 0106 GPS
- Zrobione: etap 1 (#1097, poprawki #1273, #1294, #1387, #1391), etap 2 metro (#1995).
- Etap 4 (siatka na ekranie ładowania) nieaktualny: od ADR-0115 strony siatki maluje się leniwie w plasterkach (`walk-pages.ts`, `gps-tracker.ts`: SLICE_MS 4, SLICE_SHARE 0,05). Skreślić.
- Etap 3, znacznik w zapisie: `gps-controller.ts` `reset()` czyści go przy wczytaniu. Wzór: `Preferences.trackedQuest?` w `packages/core/src/state/domain-state.ts:31`, pole opcjonalne w zapisie. Propozycja: `waypoint?: {x, z}` obok. Nieobecne pole nie zmienia JSON-a, więc nie powinno ruszyć złotego hasha nowej gry (`stateHash` liczy z `JSON.stringify`, `replay.ts:25`; przebiegu nie robiłem). Zasada repo wymaga podbicia schematu 69 → 70 z migracją. Po H1 K2, bo `gps` wchodzi do `SESSION_PARTS`.
- Etap 5, drzwi i kondygnacje: pomiar w `trasa-2h.md:132` (ziarno 77): z kliniki linia przecina ścianę ok. 2 m, z Koi mija drzwi o 3–7 m; z baru na podwórze obchodzi budynek, choć tylne drzwi są 24 m dalej. Graf gotowy: `S7_NAV` ma `s7-koi-back-in/out` i `s7-clinic-in/out` (`interiors.ts:341`), całość w `worldNav` (`world-map.ts:489`). Kapsuła, Trasa i pasaże poza grafem wymagają sprawdzenia.
  Test: z kliniki, z Koi, z P-2 i z W-3, ziarna 77 i 1–5: 0 odcinków przez ścianę, Koi → podwórze ≤ 40 m. Na mapie odcinek bieżącej kondygnacji pełny, reszta przygaszona, strzałka góra/dół.
- Nieaktualne założenie „gracz chodzi”: jazda jest od ADR-0097, a w `packages/app/src/gps` i `gps-controller.ts` nie ma niczego o jeździe. Nowy etap 6: w aucie trasa po grafie pasów. Gotowe A* `laneRoute` w `packages/sim/src/world/police-lanes.ts:157` (czas przejazdu, jednokierunkowe przez graf). Przeliczenie po zejściu 12 m, dojście 15 m, ostatni odcinek pieszo (propozycje). Po ADR-0133, bo zmienia pasy. Potrzebny eksport z `@seki/sim` (dziś w indeksie nie znalazłem).
- Powiązane glitche: G-1264, G-1323, G-1954, G-1108.
- Coś nowego: „cicha droga”. Druga trasa, która omija pola widzenia zeskanowanych kamer i znane patrole. Tylko droższe komórki w siatce, bez symulacji i hashy. Kierunek dla użytkownika.

## 0107 Pad
- Zrobione: etapy 1 (#1100), 2 (#1102), 3 (#1955). Został 4, ikony pada.
- Brak w kodzie: ostatnio użyte urządzenie. 18 `<kbd` w `packages/ui/src`. Podpowiedzi składa `hint-sync.ts` (`hintVm`: klawisze z `keymapFor`, dotyk osobno), więc pad to trzecia gałąź tego samego miejsca. Mapa przycisków w `engine/src/input/keymap.ts:298` (A skok, X użyj, Y apteczka, B kucnięcie i unik, LB broń, RB zdolność, LS bieg i klakson, RS skan, View kamera).
- Luki: G-1953 (Breach bez pada i Escape), G-1954 (mapa). Pad nie wybiera quickhacków (`quickhack: 0`, `keymap.ts:320`).
- Propozycje: `inputDevice: keyboard | pad | touch` w store UI, zmiana po pierwszym naciśnięciu albo gałce > 0,3; znaczki w CSS, bez plików i licencji; domyślnie litery Xbox, dla `gamepad.id` z `054c` znaki PlayStation; tabela `satisfies Record<akcja, znak>`.
- Test: dla każdej akcji z ekranu sterowania i każdej podpowiedzi istnieje znak pada; naciśnięcie pada podmienia, klawisza przywraca. Do niezaliczenia: usunięcie jednego wpisu.
- Kolizje: G-1982 (radio N, klakson B), #2017 dotyka tych samych okien. Bez zapisu i hashy.
- Nie sprawdzone na prawdziwym padzie.

## 0079 Urządzenie docelowe i APK
- Zrobione: etapy 1 (#465), 2 (#469, #470). Ostatni zielony przebieg APK 18.11, tagów brak, więc APK jest z ponad miesiąca temu.
- Zostało: etap 3 pomiar na telefonie, etap 4 podpis.
- Braki: scen, czasu, progów klatek i drogi oddania wyniku. `phone-low` podniesiony od decyzji: 1,2 → 1,4 → 1,47 mln trójkątów (`tools/perf-budgets.json`), bez pomiaru na telefonie. Brak automatycznej jakości i limitu klatek (backlog.md:184).
- Propozycja: `?bench=1` i przycisk w ustawieniach: reference, krakowskie-tpp, rynek-tpp, alchemia-tpp i jazda autem po 60 s, potem 10 minut pętli na nagrzanie; raport do skopiowania. Progi (propozycja): mediana ≤ 33 ms, p95 ≤ 50 ms, spadek po 10 minutach ≤ 20%. Pamięć tylko raportowana, bo przeglądarka nie podaje jej wiarygodnie.
- Użytkownik: 15 minut z telefonem, 30 czy 60 kl./s, klucz podpisu.
- Nie sprawdzone: sekrety Actions (API 403) i lista wydań.

## 0123 PBR
- Szkic odłożony 12.12 i 16.12 (decyzje.md:196, 230), bez kodu, 9 etapów i dwa style do utrzymania.
- Zalecenie: zamknąć. Miejsce na wyróżnik jest w obecnym stylu: kreska, raster i paleta reagujące na stan Seki (pościg, wspomnienie, przeciążenie).

## 0121 Kontekst agentów
- Zrobione: E1–E5 (#1653, #1654, #1655, #1656, #1658, #1659, #1662, #1816).
- Zostało: miara po ok. 20 agentach, pilot kart mapy na ADR-0120 (E3 odłożony 13.12, więc pilota nie da się dokończyć), odłączenie PodRcr przyjęte 16.12, a jego CLAUDE.md i umiejętności dalej są w kontekście tej sesji.
- Miara policzona teraz z `/root/.claude/kontekst-dziennik.md` (mediana startu, tys. tokenów):

| Rola | Wpisy | Start | Budżet | W budżecie |
|---|---|---|---|---|
| feature-builder | 230 | 55,2 | 30 | 43 |
| lublin-rozrost | 78 | 36,8 | 40 | 43 |
| glitch-fixer | 259 | 24,8 | 30 | 154 |
| change-verifier | 270 | 33,1 | 20 | 36 |
| topography-curator | 41 | 18,9 | 20 | 23 |
| glitch-hunter | 4 | 15,1 | 30 | 4 |

  667 wpisów z 1735 linii to błąd sondy, więc próba jest niepełna.
- Propozycja: budżet weryfikatora 35, buildera 55 (dzisiejsze mediany) albo cięcie wejść, potem zamknąć; sonda pomija brakujący transkrypt; nieaktualny limit raportu 2,5 → 1,5 tys. znaków (decyzje.md:446).

## 0046 Strategia e2e
- Zrobione: podział i pięć grup (#1791).
- Dług: `test.setTimeout(180_000)` w `e2e/touch.spec.ts:30,98` i ośmiu miejscach `touch-layout.spec.ts`, 150 s w `models.spec.ts:9`; dłuższe limity w innych plikach bez wpisu; 11 wyjątków w `tools/test-time/src/exceptions.ts`; przesłanianie dla kamery we wnętrzu (backlog.md:130).
- Nieaktualne: punkty o `smoke*`, punkty o `reference` (zmienione przez 0079), `phone-low` 1,4 mln (jest 1,47).
- Propozycja: ADR zostaje regułą, dług do backlogu tabelą, a przesłanianie jako osobny punkt: z wnętrza rysować tylko komórki widoczne przez drzwi i okna, cel `reference` 184/76 (ostatni pomiar w ADR 199/85), migawka bez różnic.

## 0057 Ekran ładowania
- Etap 1 (#102). W etapie 2: tło tytułu załatwione (#1853, #1854: Start → gra 22,7 → 13,1 s pod SwiftShaderem). Zostają: podgląd postaci poza etapem `shaders` (`renderer-loading.ts` nie zna `PreviewStage`; `preview.warm()` w `main.tsx` ubiera Seki wcześniej), synchroniczne `newGame`/`restore` w `session-flow.ts`.
- Brak budżetu czasu. Propozycja: klik → ekran ładowania ≤ 100 ms, start ≤ 10 s na telefonie odniesienia (zmierzyć w pomiarze 0079), CI jako raport: dziś 14,1–24,7 s, mediana 15,3 (G-1864).
- Po H1 P1 i P4 (te same pliki). G-1988 robi P1.
- Coś nowego: „Poprzednio”: przy wczytaniu 2–3 zdania z ostatnich zdarzeń zapisu. Treść z dziennika, bez nowych danych w zapisie. Kierunek dla użytkownika.

## 0031 God objecty
- Zakres pierwotny zrobiony (#140–#199, `god-objects-baseline.json` = `{}`). Runda 2 (22.12): H8a–d (#2005, #2011, #2014), H10 (#2003), H9a (#2012) w main; H3 (#2010) i strażnik (#2013) otwarte.
- Zostało: reszta H9, H1 (plan H1, 8 PR-ów), H4, H5. Bez decyzji: H2, H6, H7, H11–H15.
- Brak: ADR nie zna rundy 2 ani progów pól. Dopisać sekcję „Runda 2” z tabelą i statusem; źródło `docs/plany/god-object-hunt-22-12.md`.
- Kolizje: H5 po 0133 P2b2 (#2016), H6 i H14 po H1, H2 rusza zapis i flagi, więc osobny ADR.

## Pominięte
- 0001: stała reguła warstw bez etapów, pilnowana przez dependency-cruiser (pliku konfiguracji nie otwierałem).
- 0002: miniplex w użyciu, bez etapów; `bitecs` tylko warunkowo po profilowaniu.
- 0054: proces wdrożony, ostatnia zmiana #2004 z 22.12, bez etapów.
- 0056: etapy 1–5 w main (#59, #63, #64, #66), baza skanu 0. Reszta to G-1884 i G-1962 w rejestrze.
- 0122: E1–E15 w main (#1671–#1702, #1819), skrypty w `package.json`.

## Nie sprawdzone
Gra na urządzeniu, prawdziwy pad, stan sekretów i wydań na GitHubie, wpływ proponowanych zmian na złoty hash, kompilacja shaderów podglądu w praktyce.
