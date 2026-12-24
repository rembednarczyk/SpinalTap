Zadanie: ADR-0115 commit 8, część A. Commit 7 (#1365, id bytów ze slotów kafli) i poprawki ADR (#1368) są na main.

Przeczytaj:
- ADR-0115 w całości, zwłaszcza §5, §10 (punkt 8), sekcje „Wykonanie (commit 6)” (patrol-world i drone-world) oraz „Wykonanie (commit 7)” (punkt „Do commitów 8 i 9”);
- ADR-0114;
- docs/agenci-zasady.md.

## Podział commitu 8
Punkt 8 to trzy osobne zmiany. Każda idzie osobną gałęzią i osobnym PR-em, bo są ryzykowne (sim, app, renderer):
- **A (teraz)**: `StreamCatalog` liczy chunk dopiero przy jego wejściu do strumienia. Klucze postaci (`byKey`, `places`), które czytają zapis i zagrożenie (G-901), idą do indeksu kluczy niezależnego od treści chunka.
- **B (następna)**: app. Etap `city` w `prepare` czeka na pierścienie wokół startu. Kafle ładują się w `MAP_TILE_DRAW_RADIUS`, z ekranem błędu i ponowieniem (ryzyko z E1a).
- **C (potem)**: `patrol-world` i `drone-world` per chunk, z przeplanowaniem tras w budżecie klatki.

Jeśli po przeczytaniu kodu inny podział okaże się lepszy (inna kolejność albo inne cięcie), zaproponuj go w raporcie i zrób najpierw tę część, od której zależą pozostałe.

## Część A
Gałąź `feat/mapa-kafle-e2-katalog-leniwy` od origin/main:
`git fetch origin main && git checkout -b feat/mapa-kafle-e2-katalog-leniwy origin/main && pnpm install --offline`

Ciężkie komendy puszczaj przez /home/user/bin/seki-heavy, sondy miasta partiami. Nie pushuj.

Zakres:
- `StreamCatalog` nie buduje szablonów wszystkich chunków przy starcie. Chunk liczy się przy pierwszym wejściu do strumienia, a potem jest w pamięci podręcznej albo zwalniany. Uzasadnij wybór pomiarem heap.
- Indeks kluczy postaci (`byKey`, `places`) dla całego miasta, niezależny od treści chunka. Zapis i zagrożenie (G-901) czytają go jak dziś.
- Wynik gry nie może zależeć od kolejności liczenia chunków. Test: trzy kolejności wejścia oraz wyjście z ponownym wejściem dają ten sam stan, ten sam `snapshot()` i te same id.
- Przy okazji:
  - komentarz w `packages/sim/test/alchemia-pavilion.test.ts:155` („ids (from ROOM_ID_BASE, in order) stay”) jest nieaktualny po commicie 7. Popraw go.
  - kontrola importu, propozycja kuratora z #1365: test osm-import albo `tables:check` sprawdza `figures.rejected["off every chunk"]` z `buildProps()` i jest czerwony przy wartości powyżej 0. Baza to 0. Powód: postać, która wypadnie poza chunki, dziś znika po cichu. Osobny commit.
- Przebieg Lublina i złoty hash podłogi bez zmian. Jeśli przebieg się zmieni, zatrzymaj się i ustal dlaczego.

## Testy i wzorce
- Testy padają bez zmiany tam, gdzie to możliwe. Przy zmianie czysto wydajnościowej dowodem jest pomiar przed i po, a testy pilnują, że zachowanie się nie zmieniło.
- Wzorce:
  - Lazy Load / Virtual Proxy (Fowler PoEAA);
  - indeks pomocniczy niezależny od treści, jak w Spatial Partition z Game Programming Patterns;
  - Unreal World Partition (komórki ładowane przy wejściu).

  Różnice opisz w ADR-0115, w nowej sekcji „Wykonanie (commit 8, część A)”.

## Bramki (ADR-0115 §10)
- `pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`.
- Testy sim, engine i app.
- `pnpm exec vitest run tools/code-health`. Każdy nowy test lokalnie poniżej ok. 5 s.
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`).
- `hashes:check`, złoty hash podłogi bez zmian, skróty struktur z E1b.
- Test dwóch równych przebiegów Lublina.
- Pomiar `pnpm bench:ab`: import, `setup`, heap. To główny cel tej części, więc podaj liczby.
- Sondy kuratora z #1355 (scratchpad/topo-1355/).

## Commity i raport
Commity w Conventional Commits po polsku, bez prefiksu `wip`. Każdy commit kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.

Raport po polsku:
- liczby przed i po;
- testy;
- czy przebieg się zmienił;
- propozycja podziału B i C;
- czego nie sprawdzono;
- gałąź i SHA.
