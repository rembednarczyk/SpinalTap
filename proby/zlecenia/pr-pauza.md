Naprawia: G-1941, G-2091, G-2036, G-2037

W pauzie i w oknach, które zatrzymują grę, postacie, auta, drony i kamera stoją, a kroki milkną. Reflektor drona gaśnie razem z dronami. Do tego dwie brakujące sceny testów ruchu i trafniejszy wybór testów przy zmianie ruchu.

## Pauza (G-1941)
**Przyczyna.** Pętla rysowała obraz między dwoma ostatnimi krokami symulacji także wtedy, gdy symulacja stała, więc wszystko drżało o ułamek kroku. Zegary rendererów szły dalej, a dźwięk pamiętał ostatnią prędkość bohaterki.

**Zmiana.** O tym, czy świat stoi, mówi jedno miejsce: `SessionLoop.running` i `still`. Korzystają z niego pętla, zegar świata w rendererze i dźwięk, więc nowy widok na tym zegarze nie potrzebuje własnego wyjątku.
- Obejmuje menu pauzy, okna zatrzymujące grę, menu postaci, ekran końca i czekanie na kafle mapy.
- Stoją ludzie, auta, drony, metro, ramiona linii W-3, kamera, cząstki walki, smugi, błyski i ostrzegawcze lasery snajperów.
- Pojedyncze dźwięki rzeczy (przejeżdżające auto, ramiona i para W-3, krople) czekają i nie są nadrabiane.
- Po wznowieniu obraz rusza z tego samego miejsca, bez skoku. W pierwszej klatce po wznowieniu położenia z symulacji jeszcze stoją, a zegar renderera (drony, animacje) już rusza.

| 144 Hz, sprint, symulacja stoi | Przed | Po |
| --- | --- | --- |
| Ruch postaci na klatkę, średnio | 4,8 cm | 0 |
| Ruch postaci na klatkę, najwięcej | 5,8 cm | 0 |

**Bez zmian w pauzie:** deszcz, neony, szyldy i światła dalekiego miasta idą dalej jak dotąd, muzyka i pętle tła też. Nowe pioruny i zmiana pogody czekają, jak dotąd, bo liczy je zegar gry; chmury nie mają własnego ruchu. Dalej idą też para z ulicznych włazów i wyciągów oraz para i iskry spawania W-3: to systemy cząstek Babylona na zegarze silnika, którego ta zmiana nie rusza. W W-3 ramiona stoją więc, a iskry lecą dalej z tych samych dwóch punktów. Kamera w pauzie się nie obraca, a zmiana wielkości okna dalej poprawia kadr. Tytuł i ekran śmierci chodzą jak dotąd.

**Dźwięk przy czekaniu na kafle:** czekanie na mapę liczy się teraz jak postój, więc silnik jej auta i szum aut na repulsorach milkną także wtedy, a dotąd grały dalej. Silnik gaśnie w 0,25 s i startuje od nowa. Przy szybkiej jeździe na wolnym łączu może być słychać przerwy; nikt tego nie odsłuchał.

**Drony** stoją teraz w pauzie razem z resztą świata. G-254 zamknięto 18.11 decyzją, że mogą w niej latać, więc poprawka nie była wtedy potrzebna; teraz wychodzi sama z jednego zegara.

## Reflektor drona (G-2091)
`DroneViews.hide()` chował drony, ale światło ostatniego patrolu zostawało w scenie. Teraz gaśnie i wraca z następnym patrolem. Doszły testy kadru co do lampy na skrzydle i plamy na stopniu. Czyszczenie zakresów w `Fleet.rebuild` ma test od G-2148.

## Sceny ruchu (G-2036)
Kod ruchu bez zmian.
- **Wrak przy miejscu pojawiania:** wrak z przeciwnego pasa stoi 0,3 m od boku auta, które ma wjechać. Auto nie wjeżdża, gdy wrak jest obok albo 12,5 m przed nim, a wjeżdża, gdy jest 15 m przed nim albo 0,45 m od boku.
- **Strzał w zwolnionym świecie:** strach kierowcy mija w tempie 0,3 s na sekundę, bez zwolnienia 1 s na sekundę.

## Wybór testów (G-2037)
**Przyczyna.** Testy ruchu łączy z kodem tylko zdarzenie klaksonu, a po podziale ruchu nadaje je jedna część. System sam nic nie nadaje, a jego wspólne kroki importuje kilka części, więc nie miały właściciela.

**Zmiana.** Moduł należy do źródła także wtedy, gdy pozostali jego użytkownicy są częściami tego źródła, a źródło bez własnych zdarzeń odpowiada za zdarzenia swoich części. Limit 40 plików i lista `far.json` bez zmian.

| Zmieniony plik | Testów przed | Testów po | Wypadło |
| --- | --- | --- | --- |
| `traffic-system` | 10 | 13 | 0 |
| `traffic-yield` | 14 | 17 | 0 |
| `traffic-spawn` | 7 | 10 | 0 |
| `traffic-clock` | 8 | 11 | 0 |
| `vehicle-system` | 37 | 37 | 0 |
| `combat-system` | 31 | 31 | 0 |
| `ai/crowd-walk` | 16 | 27 | 0 |
| `systems/index` | 12 | 12 | 0 |
| `fight-notes` (engine) | 17 | 17 | 0 |

W próbie 199 modułów średnia urosła z 20,21 do 20,34 testu na zmianę i żaden test nie wypadł. Testy bez zdarzenia klaksonu (np. `kairos-traffic`, `traffic-appear-*` z G-1650) dalej nie wchodzą do wyboru przy tych modułach.

## Testy
- **Mutacje** (`docs/mutacje/pauza.json`): 45 z 45 padają. W pierwszym przebiegu dwie przeszły (kadr drona, plama na stopniu), testy poprawiono i puszczono je ponownie. Stałych do `--auto-progi` zmiana nie ma. Bez testu są rzadkie kroki zegara dźwięku (karta w tle, `soundscape-clock.ts`) i filtr `owners` w `select.ts`: usunięcie filtra przechodzi testy, ale wyniku nie zmienia, bo `eventsOf` i tak pomija zdarzenia, które nadaje sam zmieniony plik.
- **`pnpm dowod`:** testy G-1941, G-2091 i G-2037 padają z plikami z main i przechodzą ze zmianą. G-2036 to same testy, ich dowodem są dwie mutacje z wpisu.
- **`pnpm gates`:** typy, lint, zależności, testy powiązane, hashe i build zielone. `code-health` w pierwszym przebiegu padł na za długiej pomocy `test:related` (16 linii, limit 15). Pomoc skrócono, a bramkę puszczono drugi raz: zielona.
- **Wszystkie testy `packages/app`:** 1568 z 1568.
- Złoty hash i schemat zapisu bez zmian. Zapadka `code-health` dla `main.tsx` spadła ze 147 na 144.

## Nie sprawdzono
- Prawdziwej przeglądarki i telefonu: pomiar i testy idą bez karty graficznej, dźwięku nikt nie słuchał.
- Pary i iskier spawania W-3 w pauzie: opis wynika z kodu. Para z włazu i z wyciągu kuchni jest zmierzona, idzie dalej.
- Testów e2e, w tym migawek NPR; puści je CI.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
