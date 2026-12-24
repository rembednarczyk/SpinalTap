Zadanie: ADR-0115 commit 5 (engine): odpowiedniki per chunk i budżet przebudowy. Commit 4 (#1349) jest scalony na main jako 6f102bbf. Przeczytaj ADR-0115 w całości, zwłaszcza §2 „Wykonanie (commit 4)” z poprawkami, §5 i §10. Przeczytaj też ADR-0114, ADR-0014 (histereza) i ADR-0057 (prepare).

Gałąź: `feat/mapa-kafle-e2-silnik` od origin/main (b31cae5b albo nowszy). W worktree:
`git fetch origin main && git checkout -b feat/mapa-kafle-e2-silnik origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy, sondy miasta partiami (pełne miasta naraz kończą się OOM). Nie pushuj.

Zakres, małymi commitami. Jeśli zakres jest za duży na jeden PR, oddaj najpierw punkty 1–2 jako gotowe, a resztę rozpisz jako plan.
1. Budżet przebudowy komórek na klatkę w `MapCity.flush`:
   - najbliższe fokusowi najpierw, w budżecie czasu albo liczby komórek, jak `StreetProps` piecze bloki;
   - indeks gruntów w `MapCells.touch` zamiast przeglądu wszystkich komórek przy każdym `despawn` (pierwsza klatka skoku: 7970 wywołań portu w 0,4–0,6 s).
   Kryterium:
   - pierwsza klatka skoku, przyjazd metrem i pierwsze klatki jazdy bez klatki ponad budżet; zmierz przed i po sondą przyjazdu z #1349 (scratchpad: skala-ab-*.txt, v1349/v1349-probe.test.ts);
   - obraz po zbiegnięciu się kolejki taki sam jak bez budżetu (test);
   - start gry i `prepare` nie wolniejsze.
2. Fokus cieni i slotów świateł na pasażerze metra w czasie jazdy (dziś idą za kamerą w wagonie), tak jak `namesFocus`. Do tego dwie uwagi weryfikatora #1349:
   a. zapis w wagonie i wczytanie: `clear()` zeruje jazdę w rendererze i nikt jej nie ustawia ponownie (G-1048), więc do końca jazdy fokus to kamera. Ustal, skąd renderer ma dostać cel jazdy po wczytaniu, bez zmiany kontraktu `RenderPort`, jeśli się da. Jeśli wymaga to zmiany kontraktu, zatrzymaj się i oddaj propozycję z ADR-em;
   b. test połączenia w rendererze: dziś żaden test nie przyłapie powrotu do `focus` w `babylon-renderer.ts` (ok. linii 457). Ten sam brak dotyczy `chase` floty aut (#1347). Wybierz jeden wąski sposób testowania połączeń `BabylonRenderer.frame` bez przeglądarki (NullEngine albo wydzielona czysta funkcja klatki) i obejmij nim oba.
3. Odpowiedniki per chunk z §5:
   - `map-city` (`despawn` mebli przebudowuje fasady przy nich; test dwóch kolejności i wejścia, wyjścia i wejścia);
   - `patrol-world` i `drone-world` (części per chunk z widoków, id z `viewId`);
   - `room-sound-map`;
   - `far-city` (zastępniki tylko w pierścieniu dalekim, `skyline.ts`).
   Każdy osobnym commitem z testem kolejności.

Wzorce (opisz w ADR-0115 różnice):
- Unreal World Partition (komórki i streaming sources);
- budżet pracy na klatkę (time-slicing, „Game Programming Patterns”: Update Method i kolejka zdarzeń);
- indeks przestrzenny (spatial hash) dla `touch`.

Zasada z przeglądów #1349: obraz w danym miejscu zależy tylko od miejsca, nie od drogi dojazdu. Sondy kuratora i weryfikatora w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/topo-1349/ i …/v1349/ to testy przyjęcia. Uruchom je na końcu.

Bramki (ADR-0115 §10):
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`;
- testy sim, engine i app;
- skan glitchy bez nowych miejsc;
- złoty hash bez zmian, `hashes:check`;
- test dwóch równych przebiegów Lublina;
- migawka `npr-perf` bez zmian (obejrzyj);
- pomiar przed i po etapu `city` i `prepare`.
Czas nowych testów lokalnie mierz z celem kilku sekund, limit to 20 s (job „Unit test time”). Limitów nie podnosisz.

Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku:
- liczby przed i po: klatka skoku, przyjazd, pierwsze klatki jazdy, `prepare`;
- testy, które padają bez zmian;
- co zostało na commity 6–9;
- czego nie sprawdzono;
- gałąź i SHA.
