# Brief: ADR-0115 B3c2 (sim): czytelnicy całego miasta poza ruchem nad rejestrem kafli

Repo: /home/user/SpinalTap, własny worktree, gałąź `feat/mapa-kafle-b3c2` od origin/main (B3c1 scalony w #1453, 53de3ac2). Nie pushujesz. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c2-raport.md, logi i sondy w scratchpad/b3c2/.

## Najpierw przeczytaj
- CLAUDE.md (reguły twarde, testy ADR-0046, god objecty ADR-0031, topografia).
- ADR-0115 „Plan B3c” (wiersz B3c2 i dowody pod tabelą, m.in. test murów nad duchami rejestru) i sekcję „Wykonanie (B3c1)”.
- Raporty B3c1: scratchpad/skala-b3c1-raport.md, przegląd kuratora k1453-raport.md, weryfikacja v1453-raport.md.

## Zakres (wiersz B3c2)
- Klucze `LUBLIN_STREET_PROPS` bez budowania tablicy mebli (dziś każdy import pada najpierw na `Object.keys(LUBLIN_PROP_TABLE)` w `lublin/index.ts`).
- `cleared-buildings` per kafel (W-3 dopiero z kaflem nabrzeża).
- `lamp-hosts` per chunk.
- Test: import mapy świata, indeksu treści, streamera i zapytanie o mur nad rejestrem wokół startu bez odczytu duchów; mur na Starym Mieście nie czyta Nabrzeża; po wejściu kafli nabrzeża wynik równy całemu miastu.
- Wynik dla gracza równy main (skróty treści, symulacji i zapisu jak w B3b3b2b; złoty hash bez zmian; `scan:diff` bez zmian).

## Uwagi z przeglądów B3c1 do zrobienia przy okazji
- v1453: dopisz test wypełniania duchów kafla z kilkoma chunkami (mutacja „wypełnij tylko pierwszy chunk kafla” przechodziła zielono).
- G-1150 (równoległe `enterMapTiles`) i wspólna miara odległości kafla i scenerii (k1453) należą do B3c6; nie rób ich teraz, chyba że wynikną same.

## Wzorzec
Lazy Load i Spatial Partition (Game Programming Patterns), streaming świata kafelkami; Proxy (GoF) dla niewczytanych chunków. Opisz w sekcji „Wykonanie (B3c2)” ADR-0115, czym się różnimy.

## Lekcje repo
- `lazyArray`/`lazyRecord` to Proxy; w gorących pętlach zwykłe tablice albo funkcje z własną pamięcią (Proxy w sieci ruchu kosztowało +4,7% na krok).
- Pole rekordu dodawane warunkowo spreadem daje dwie mapy V8; pola zawsze w literale.
- Leniwe miasto przenosi koszt do pierwszego testu pliku: oprawa `beforeAll` buduje miasto. Nowy test do 50% z 20 s (bramka czasu); każdy nowy test krótki.
- Pomiar w parach `bench:ab` dla kroku miasta i sesji, gdy zmieniasz czytelników w ścieżce symulacji.

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy sim/core/persistence i engine/app, `pnpm hashes:check`, `pnpm tables:check`, skan glitchy i `pnpm scan:diff origin/main report`, `tools/code-health`, `pnpm build`. Ciężkie komendy przez /home/user/bin/seki-heavy; vitest z katalogu repo. Zmiana dotyka treści `lublin`, więc orkiestrator zleci przegląd `topography-curator`.

## Commity
Conventional Commits po polsku, małe; stopka każdego commita (także merge):
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu w treści. Nigdy amend, force-push, gołe `git stash`; `rm` z pełną ścieżką. Nie pushuj. Jeśli zakres przekroczy ok. 25 plików, podziel i opisz podział w ADR.

## Raport (po polsku, wprost, bez myślników em)
Gałąź i SHA, commity, co zrobione, liczby przed i po (wywołania treści przy imporcie, czasy importu, paczka), dowody testów (mutacje), bramki z logami, czego nie sprawdzono, znaleziska w formacie `rej.py g-new` (z `--status zgłoszone`).
