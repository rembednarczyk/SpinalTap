Naprawia: G-2120, G-2119

## G-2120: Hebi strzelał przez murek
Symulacja prostuje strzelca w 0,3 s i pozwala mu strzelić przy kucu 0,3. Klip wyjścia z osłony grał swoje 1,2 s, a broń szła w górę dopiero po strzale.

- Wyjście zza niskiej osłony idzie za `Transform.crouch` z symulacji, bez drugiego zegara (`cover-clips.ts`).
- `Transform.aim` strzelca, który się wychyla, rośnie razem z kucem i jest pełny przy progu strzału (`render-sync.ts`).
- Tempo symulacji, trudność i liczby gangsterów oraz policji bez zmian.

Wysokość lufy przy strzale (murek 1,2 m):

| Arena | Przed | Po |
|---|---|---|
| `oslona`, 2,98 s | 0,50 m | 1,36 m |
| `oslona-ranny`, 2,65 s | 0,46 m | 1,24 m |

Zmieniony test: „stands up out of it…” w `held-stance.test.ts` wymagał, żeby biodra 0,2 s po rozpoczęciu wstawania były nadal na dole, czyli pilnował błędu. Teraz pilnuje wysokości z kucu symulacji. Sprawdza 0,3 s wstawania zamiast 0,9 s i nie wymaga już skrętu klatki z klipu wyjścia, bo strzelec tego klipu nie gra. Limit skoku stawów (8 cm) bez zmian; limit zwrotu głowy (4°) jest powiększony o to, jak rozgląda się ta sama postać stojąca.

## G-2119: klatka w połowie drogi przy wsiadaniu
Miejsce na fotelu było przeskokiem, ale zwrot z poprzedniego kroku zostawał od drzwi, więc obraz między krokami obracał Seki wokół fotela. `placeSeat` ustawia teraz także zwrot. Przeskok jest jawny: ustawia go miejsce, które przestawia postać, bez progu prędkości i bez zmiany kontraktu w `core`.

Obrót między połową kroku a jego końcem spadł z 0,79 rad (druga strona auta 0,83) poniżej 0,12 rad, także pod Kairos. Wysiadanie, metro, wczytanie zapisu i załoga radiowozu nie miały tego błędu; pilnuje ich ten sam test. (Test metra pilnuje samego obrazu: zwrot wyrównuje tam `interpolationSystem`.) Siadanie na leżaku w kinie miało ten sam błąd, 0,21 rad na krok; naprawione w `sitDown`, test w `ck-cinema.test.ts`. Bieg i auto przy 40 m/s dalej są rysowane między krokami.

## Dowód
- `pnpm dowod` dla obu glitchy: testy padają bez zmiany, przechodzą z nią.
- Paski z areny `oslona`, `oslona-ranny`, `auto` przed i po, oraz klatki co pół kroku przy wsiadaniu.
- Mutacje: `docs/mutacje/arena-oslona-auto.json` z `--auto-progi`: 20 z 20 pada. Po kontroli doszły dwie mutacje, sprawdzone lokalnie, obie padają: powrót strzelca za osłonę i leżak w kinie.
- `pnpm gates`: typecheck, depcheck, code-health, testy powiązane, hashe i build zielone za pierwszym razem. Lint padł na czterech wyrażeniach w nowym teście; po poprawce samego testu lint, typecheck, code-health i ten test są zielone, pozostałych bramek nie powtarzano.
- Złote hashe i zapis bez zmian.

## Znane, nienaprawione
- Kucający Hebi wystaje głową nad murek 1,2 m: staw głowy jest na 1,20 m. W symulacji skulone ciało też ma więcej niż murek, 1,26 m.
- Seki po rozkazie schowania się jest w symulacji na dole po 0,22 s, a na obrazie po ok. 0,9 s (pół drogi po ok. 0,6 s): klęknięcie gra własnym tempem z założenia (ADR-0090 pkt 15).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
