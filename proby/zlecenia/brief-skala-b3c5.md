# Brief: ADR-0115 B3c5, sieć ruchu per kafel (lublin-rozrost)

Start: świeży origin/main po scaleniu #1503 (B3c4) i #1492 (G-1158, zapis v57). Gałąź feat/mapa-kafle-b3c5.

Cel (tabela ADR-0115, wiersz B3c5): sieć ruchu per kafel. Trasy z id z łańcucha zamiast numeru, skrzyżowania per komórka, pojazdy tylko na trasach wczytanych kafli; systemy dostają zwykłe tablice z rejestru. Kryterium: wynik równy main przy całym mieście; Lublin bez złotej liczby, test dwóch równych przebiegów. Przy >25 plikach podziel na B3c5a (sieć) i B3c5b (systemy) i oddaj tylko pierwszy.

Pomiar wyjściowy: start czyta 78 chunków nabrzeża, wszystkie przez sieć ruchu (`traffic-net`, `traffic-parking`, `traffic-junctions`, import `@seki/sim` z terenem W-3). Cel: 78 → 0 (albo uzasadnione resztki z listą). Sonda szpiega: `b3c4/tools/spy.sh` z raportu B3c4 (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c4-raport.md, katalog scratchpad/b3c4/).

Decyzja do podjęcia na tym kroku (warunek kuratora #1503, ADR-0115 sekcja B3c4): osie ulic w warstwie `map` (ok. 7,5 MB tekstu na Lublin) albo liniowe odniesienie (ISO 19148 Linear Referencing: `s0`, id łańcucha i jego długość przy każdym odcinku). Zmierz oba (rozmiar, odczyty kafli) i wybierz z uzasadnieniem w ADR; jeśli wybór zmienia granice pakietów albo kontrakt, opisz go jako decyzję architekta do mojego przeglądu przed implementacją systemów (zatrzymaj się po pomiarze i oddaj raport, jeśli wybór nie jest oczywisty).

Wzorce: Spatial Partition i Lazy Load (Game Programming Patterns, jak B3c1–B3c4), Linear Referencing (ISO 19148 / OGC), stabilne identyfikatory zamiast indeksów (jak `parkedPlace` w B3c4). Opisz różnice.

Warunki od kuratora i weryfikatorów:
- Kolejność tras i pojazdów nie może zależeć od kolejności wczytania kafli (sprawdź jak v1503: trzy procesy, różna kolejność, ten sam md5).
- Zasięg wczytania działki obejmuje `nearestWall`, `inBuilding` i `byLane` sąsiada przy krawędzi kafla (B3c6).
- Policja i hovercary Tessenu (ADR-0116, graf pasów i A* z #1477) korzystają z sieci ruchu: nie zmieniaj ich zachowania; test, że wezwanie radiowozu działa tak jak na main.
- Leniwe budowanie nie może utrwalić wartości z niewczytanego kafla (k1498).
- Zapis: jeśli trasy/pojazdy w zapisie mają numer trasy, migracja na id łańcucha z podbiciem `SAVE_SCHEMA_VERSION` (po v57) i testem w `packages/persistence/src/migrations.ts`.
- Złoty hash podłogi testowej tylko ręcznie i z opisem reguły w commicie (podłoga nie ma aut, G-1177, więc pewnie bez zmiany).

Bramki: typecheck, lint, depcheck, code-health, test:related, test:rerun dla sim/core/persistence/app, hashes:check, scan:diff origin/main, build. Testy z katalogu głównego worktree. Ciężkie przez /home/user/bin/seki-heavy. Sondy mutacyjne jak w B3c4.
Commity po polsku, Conventional Commits, stopka:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez amend/force/gołego stash, bez identyfikatora modelu w repo. Nie pushuj. Sekcja „Wykonanie (B3c5)” w ADR-0115. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c5-raport.md.
