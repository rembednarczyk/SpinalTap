Zadanie: ADR-0114 „Skalowanie mapy na cały Lublin” (decyzja użytkownika 4.12, `docs/decyzje.md`), etap E0 i E1. Przeczytaj ADR-0114, ADR-0014 (streaming chunków, histereza, rezerwacja id), ADR-0057 (ekran ładowania, `prepare`), ADR-0042 i ADR-0104 (import OSM/NMT/BDOT), ADR-0083 (pamięć podręczna miasta w testach).

Pracujesz w swoim worktree od origin/main (`pnpm install --offline`). Ciężkie komendy przez /home/user/bin/seki-heavy. Nie pushuj; oddaj commity na gałęzi `feat/mapa-kafle-e0` i raport po polsku.

E0 (najpierw, osobny commit, bez zmian zachowania):
- Pomiar dziś: heap po imporcie treści `lublin` w node (sim bez renderera), czas startu sesji testowej, czas `prepare` w przeglądarce (ADR-0057; jeden przebieg pod SwiftShaderem jako raport), rozmiar paczki sim i części `lublin` (5,5 MB z 6,7 MB minified, 0,89 MB gzip; potwierdź metodą powtarzalną i dopisz skrypt do `tools/`, np. `tools/bundle-size`).
- Projekt kafla: rozmiar (proponowane 256 m, sprawdź wobec chunków dzielnic z `tools/osm-import/src/config.ts`), format (JSON+gzip albo binarny; uzasadnij pomiarem rozmiaru i czasu parsowania), wersja formatu, skrót treści.
- Kontrakt w `core/src/ports`: `MapTilePort` (albo nazwa zgodna z konwencją portów) z wersją synchroniczną dla testów i asynchroniczną dla gry. Dopisz do ADR-0114 sekcję „E0: kontrakt” z decyzjami i liczbami.

E1 (po E0, w kolejnych małych commitach):
- Generator `tools/osm-import` pisze kafle (np. `packages/app/public/map/<kafel>.json.gz`) zamiast `*.generated.ts`; `content/lublin` czyta treść przez port. W testach sim i app ładowanie synchroniczne z dysku (adapter w testach), w grze asynchroniczne przez fetch, wokół gracza w promieniu większym niż histereza ADR-0014, i w etapie 3 `prepare`.
- Determinizm: złoty hash podłogi testowej bez zmian, a test dwóch równych przebiegów Lublina zielony. Dodaj test, że kolejność ładowania kafli nie zmienia stanu.
- Identyfikatory zostają jak dziś (rezerwacja z góry z listy kafli; to E2), zapis bez zmian.
- Kryterium: paczka sim bez treści miasta (podaj rozmiar przed i po), start gry nie wolniejszy (`prepare`), wszystkie testy zielone, skan glitchy bez nowych miejsc.

Wzorzec (opisz w ADR-0114 różnice, jeśli wyjdą nowe): Unreal World Partition (komórki siatki wokół źródła strumieniowania), Unity Addressables (treść po kluczu poza kodem), kafle z/x/y OSM.

Bramki: `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy sim, app i tools/osm-import, skan glitchy, `pnpm build`; e2e tylko spec startu gry, jeśli dotykasz ładowania (`pnpm e2e e2e/<spec>.spec.ts`). Nie podnoś limitów czasu ani budżetów.
Commity: Conventional Commits po polsku, zakończone liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport: liczby przed i po (paczka, heap, czas startu, `prepare`), decyzje formatu, co zostało na E2–E5, czego nie sprawdzono, gałąź i SHA. Jeśli E1 okaże się za duże na jeden PR, oddaj E0 jako gotowe, a E1 podziel i napisz plan.
