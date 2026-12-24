Zadanie: generator scen podczas przejazdu metrem (decyzja użytkownika 5.12, `docs/decyzje.md` „Generator scen w metrze”). Zakres „teksty + obsada”, długość przejazdu bez zmian (7–11 s), bez wyborów gracza.

Stan na main: `packages/narrative/ink/{en,pl}/metro.ink` ma 10 stałych scenek `metro_ride_<n>`; `createKnotPool(lines, "metro_ride_", domain)` (`packages/app/src/controllers/compose.ts:109`) daje jedną na przejazd, bez związku z trasą (głośnik zapowiada stację spoza trasy), porą, pogodą, aktem, reputacją i czynami gracza (plotka o „dziewczynie z wraku” pada także przed kurierem Hebi). `MetroController.showRide` rozkłada linie równo po przejeździe. Obsada wagonu: `ridersFor(from, to)` w `packages/engine/src/renderer/metro-plan.ts` (2–4 z listy `RIDERS`, stała dla trasy, niezwiązana z mówiącymi), widok `metro-ride.ts`.

Przeczytaj: ADR-0032, ADR-0034 (metro), ADR-0036 (scena wagonu), ADR-0040 (czynności postaci), ADR-0042 (stacje w Lublinie), ADR-0056 (i18n), ADR-0112 (pogoda), ADR-0070 (reputacja, stopnie), ADR-0046, ADR-0031; `packages/narrative/src` (runtime ink, pule knotów, zmienne z domeny); docs/agenci-zasady.md.

Gałąź `feat/metro-generator-scen` od origin/main, `pnpm install --offline`. Ciężkie komendy przez /home/user/bin/seki-heavy. Nie pushuj.

## Zakres
1. **ADR (nowy, następny wolny numer) przed kodem:** generator jako wybór scenek regułami do faktów (Elan Ruskin, Valve, GDC 2012, „AI-driven Dynamic Dialog through Fuzzy Pattern Matching”: zapytanie z faktami, reguły z kryteriami, wygrywa najbardziej szczegółowa pasująca, z pamięcią użytych) i scenki jako storylety (Emily Short, quality-based narrative). Opisz różnice (np. reguły w danych TS przy ink zamiast osobnej bazy; determinizm).
2. **Fakty przejazdu:** trasa (`from`, `to`, przystanki po drodze, kierunek), liczba sekund, pora (godzina gry), pogoda w chwili odjazdu, akt i flagi fabuły (np. `killed:hebi_courier`, zakończenia aktów), stopnie reputacji frakcji, heat, zlecenie w toku i jego rodzaj, liczba ukończonych zleceń, przepustka metra. Fakty liczone w app z domeny (ink i UI nie znają sim; `core` trzyma typy i klucze).
3. **Przebieg sceny:** zapowiedzi głośnika tylko prawdziwych przystanków trasy w jej kierunku (JP + lokalny język, jak dziś), między nimi jedna scenka dopasowana regułami i czasem: krótka trasa 1–2 linie, dłuższa 3–4. Linie rozłożone po czasie przejazdu tak, żeby zdążyć je przeczytać (minimalny czas na linię z długości tekstu; czego nie da się zmieścić, nie wchodzi). Wybór deterministyczny z ziarna przejazdu (ziarno gry i licznik przejazdów albo tick odjazdu), bez `Math.random`; ta sama scenka nie wraca w kolejnych kilku przejazdach (pamięć użytych, zapisywana, jeśli to potrzebne; jeśli zmiana zapisu, podbij wersję z migracją i dopisz linię w ADR-0116, bo etap 3 planuje v55, albo trzymaj pamięć poza zapisem z uzasadnieniem).
4. **Obsada:** każda scenka deklaruje role (archetypy: matka z dzieckiem, doker Tessen, ganger Hebi, korpo Kagami, staruszka, student, grajek, kaznodzieja, zmęczony nocny pracownik) i ich czynności (ADR-0040: siedzi, stoi przy drzwiach, telefon, śpi). Wagon dostaje tych, którzy mówią, plus 0–2 statystów zależnych od pory (pusto w nocy, tłok rano). Przy okazji G-1119 (pasażerowie bez broni w pozie z dobytą bronią): obsada stoi w pozach bez broni, osobny commit z testem i `rej.py g-status`. Kontrakt `MetroRideView` (core) rozszerzony o obsadę od app; engine tylko ją stawia (`ridersFor` zostaje jako zapas, gdy obsady brak). Zmiana `RenderPort` to kontrakt: opisz w ADR.
5. **Treść:** co najmniej 30 scenek w ink en i pl (polski świadomie, klimat Lublina 2077: prawdziwe miejsca, frakcje Hebi, Tessen, Kagami, bieda obok techniki, humor jak dziś), w tym: scenki na porę (noc, ranek), pogodę (ulewa, smog), reakcje na czyny gracza po flagach (kurier Hebi, akty, wysoka i niska reputacja, heat), na trasę (Nabrzeże i Tessen, Targ, Stare Miasto), reklamy frakcji. Dotychczasowe 10 scenek zostaje w puli z regułami (plotka o „dziewczynie z wraku” dopiero po `killed:hebi_courier`). Nazwy stacji z ADR-0042.

## Testy i wzorce
- Testy, które padają bez zmiany: zapowiedź głośnika nie wymienia stacji spoza trasy (wszystkie pary stacji, oba kierunki); plotka o kurierze nie pada przed `killed:hebi_courier`; scenka nocna nie pada w dzień; dwa przejazdy pod rząd z tym samym ziarnem dają tę samą scenę, a kolejne przejazdy nie powtarzają scenki w oknie pamięci; obsada wagonu zawiera każdego mówiącego scenki; linie mieszczą się w czasie przejazdu przy minimalnym czasie czytania.
- Test narracji: każda scenka istnieje w en i pl z tymi samymi rolami; każda reguła wskazuje istniejący knot.
- Test sesji bez renderera (fałszywy `RenderPort`, ADR-0046): odjazd metrem przekazuje do renderu obsadę zgodną ze scenką; e2e metra (jeśli jest spec) lokalnie raz.
- Złoty hash podłogi bez zmian (metro nie jest w przebiegu podłogi); dwa równe przebiegi Lublina.

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`; testy core, narrative, app, ui, engine; `pnpm exec vitest run tools/code-health`; skan i18n bez nowych polskich literałów poza katalogami i ink; `hashes:check`; każdy nowy test poniżej ok. 5 s; plik w `changelog.d/`.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków), bez prettiera z domyślną szerokością.

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/metro-raport.md: ADR i wzorce z różnicami, fakty i reguły, liczba scenek i przykłady (3 pełne sceny z trasą, porą i obsadą, en i pl), zapis (tak/nie), testy i sondy, czego nie sprawdzono, gałąź i SHA.
