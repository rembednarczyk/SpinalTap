Zadanie: ADR-0115, commit 6, oraz mała poprawka wczytania zapisu z wagonu. Każda część na osobnej gałęzi i w osobnym PR. Commit 5, część 1 (#1355), jest scalony na main jako 47325e8d.

Przeczytaj ADR-0115 w całości, zwłaszcza:
- §3: sloty id per kafel, wzorzec Hi/Lo;
- §5: odpowiedniki per chunk;
- „Wykonanie (commit 5, część pierwsza)”;
- §10: plan commitów.
Przeczytaj też ADR-0114 i opis G-1048 w `docs/glitches-archiwum.md` albo w `docs/glitches.md`.

Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy. Sondy miasta uruchamiaj partiami, bo pełne miasta naraz kończą się OOM. Nie pushuj.

## Część A (najpierw, mała): fokus jazdy metrem po wczytaniu zapisu z wagonu
Gałąź `fix/metro-fokus-po-wczytaniu` od origin/main:
`git fetch origin main && git checkout -b fix/metro-fokus-po-wczytaniu origin/main && pnpm install --offline`
- Dziś `clear()` zeruje jazdę w rendererze. Symulacja parkuje gracza w pierwszym kroku bez `MetroDeparted`, a `MetroController.reset` celowo pokazuje ulicę (G-1048). Do przyjazdu `place` jest więc kamerą, a nie peronem celu. Nazwy tablic i kolejka komórek liczą się wtedy od złego miejsca.
- Propozycja z ADR-0115, przyjęta przez orkiestratora: aplikacja po wczytaniu bierze `domain.metro.ride` i woła `renderer.setMetroRide({ from, to, seconds: reszta })`, tą samą drogą co przy `MetroDeparted`. `RenderPort` zostaje bez zmian. Ekran jazdy wraca, jeśli G-1048 na to pozwala.
- Najpierw ustal, czemu G-1048 celowo pokazuje ulicę. Nie cofaj jego poprawki bez zrozumienia: jeśli przywrócenie ekranu jazdy psuje G-1048, przywróć tylko fokus renderera i napisz to wprost.
- Test sesji w `packages/app/test` z fałszywym `RenderPort`: zapis w wagonie, wczytanie, `setMetroRide` z celem jazdy. Test ma padać bez zmiany.
- `changelog.d`, jeśli zmiana jest widoczna dla gracza.

## Część B: commit 6, sloty widoków per kafel (core i sim)
Gałąź `feat/mapa-kafle-e2-sloty-widokow` od origin/main.
- `TILE_VIEW_BASE = 1_000_000_000 + slot × 10_000 + lokalny`. Lokalne numery idą po chunkach kafla, najpierw pierścień daleki, potem bliski, w kolejności listy (§3).
- Chunki spoza kafli zostają przy dzisiejszych schematach. Złoty hash podłogi bez zmian.
- Do tego `patrol-world` i `drone-world` (§5): części per chunk z widoków, które renderer trzyma, i id budynków z `viewId`, a nie z `SCENERY_ID_BASE + i`. Najpierw sprawdź, czy da się je oddzielić do osobnego commitu w tym samym PR.
- Testy:
  - dodanie kafla do sztucznego indeksu nie zmienia id widoków pozostałych kafli;
  - test pojemności: każdy kafel indeksu zużywa poniżej połowy zakresu;
  - przepełnienie odcina deterministycznie, z jednym błędem w konsoli;
  - test kolejności wejścia, jak w commicie 4.
- Wzorce: Hi/Lo (Fowler PoEAA) z „hi” wyliczanym ze współrzędnych kafla, Unreal World Partition. Różnice opisz w ADR-0115 w nowej sekcji „Wykonanie (commit 6)”.

## Bramki (ADR-0115 §10) dla obu części
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy sim, engine i app, ORAZ `pnpm exec vitest run tools/code-health`.
  - Lekcja z #1355: dwa czerwone przebiegi CI wzięły się z tego, że autor puścił tylko `test:rerun <pakiety>`. Klasa ponad 20 członów to czerwony test; MapCity jest już podzielona przez `CellQueue`.
- Czas nowych testów zmierz lokalnie. Cel to kilka sekund. Nowy test nie może przekroczyć 50% limitu 20 s na CI, a CI jest ok. 1,9 raza wolniejsze niż lokalnie, więc lokalnie trzymaj się poniżej ok. 5 s. Limitów nie podnosisz.
- Skan glitchy bez nowych miejsc.
- Złoty hash podłogi bez zmian, `hashes:check` czysty.
- Test dwóch równych przebiegów Lublina.
- Migawka `npr-perf` bez zmian (obejrzyj ją).
- Pomiar przed i po: import, `setup`, heap, etap `city`.
- Sondy przyjęcia kuratora z #1355 w scratchpad/topo-1355/ (`topo-1355-r4.test.ts`, `topo-1355-ratusz.test.ts`) puść na końcu części B: obraz w miejscu nie zależy od drogi dojazdu.

## Commity i raport
Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Oddaj część A, gdy jest gotowa: SendMessage do głównej sesji z gałęzią i SHA. Potem pracuj dalej nad częścią B. Na koniec raport po polsku:
- liczby przed i po;
- testy, które padają bez zmian;
- co zostało na commity 7–9;
- czego nie sprawdzono;
- gałęzie i SHA.
