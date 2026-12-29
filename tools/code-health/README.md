# code-health

Strażnicy rozmiaru, puszczani w `pnpm gates` (bramka `code-health`) i w CI: `pnpm exec vitest run tools/code-health`.

- **God objecty (ADR-0031).** `test/god-objects.test.ts`: klasa ma najwyżej 20 członów (metody, akcesory, właściwości z funkcją). Klasy ponad limit trzyma `test/god-objects-baseline.json`, baza tylko spada (`GOD_BASELINE=update` w commicie podziału).
- **Zapisy fokusu i rozmowy (H9).** `test/focus-writers.test.ts`: `focusId`, `focusPrompt`, `dialogueActive` i `talkingTo` pisze w `packages/sim/src` tylko `world/focus.ts` i stan początkowy (`context.ts`), a przerwaną rozmowę kończy `endTalk` (`world/end-talk.ts`, ADR-0136 etap 3). Gdy test pada, zamiast zapisu wywołaj `setFocus`, `clearFocus`, `openTalk`, `closeTalk` albo `endTalk`. Wyjątki są w teście po nazwie i lista tylko się skraca.
- **Plik wejścia (ADR-0121 (c)).** `test/entry-size.test.ts`: `CLAUDE.md` ma najwyżej 4096 B (bajty UTF-8). Gdy test pada, przenieś sekcję do pliku z tabeli „Gdzie szukać” w `CLAUDE.md` i zostaw tam jedną linię odsyłacza. Limitu nie podnosimy.
- **Pola, kod modułu i importy (ADR-0031, polowanie 22.12).** `test/god-measures.test.ts` liczy to, czego nie widzi limit metod (`src/measures.ts`), i trzyma wartości ponad progiem w `test/god-measures-baseline.json`:

  | miara | próg | co liczy |
  |---|---|---|
  | `classFields` | 20 | właściwości klasy bez tych z funkcją oraz `private x: X` w konstruktorze, razem z polami klas bazowych z repozytorium |
  | `interfaceFields` | 25 | pola i metody interfejsu albo literału typu razem z odziedziczonymi (`extends`, `B & {…}`, `Omit`, `Pick`; `src/inherited.ts`, G-2013) od typów z repozytorium, każda nazwa raz; typ, który tylko zawęża jeden typ bazowy, liczy się w nim; poza listą `DATA_INTERFACES` |
  | `moduleLines` | 120 | linie, które moduł wykonuje przy ładowaniu; bez importów, funkcji, klas, typów, literałów z danymi, komentarzy i pustych linii; poza tabelami z `DATA_MODULES` (treść miasta, poprawki mapy) |
  | `imports` | 40 | różne importowane moduły, także typy; bez `export … from` |

  Test pada, gdy wartość urośnie (podziel plik, progu ani bazy nie podnosimy), i gdy spadnie bez poprawienia bazy. Bazę obu testów god objectów przelicza jedna komenda, w commicie podziału i po scaleniu main, także gdy plik bazy ma znaczniki konfliktu:

  `git fetch -q origin main && SEKI_CITY_CACHE=off GOD_BASELINE=update pnpm exec vitest run tools/code-health/test/god`

  Miary z tabeli komenda tylko obniża: porównuje z bazą na `origin/main`, więc wzrost albo nowy wpis zostaje czerwony. Klasę, interfejs albo plik, który tylko zmienił nazwę lub miejsce, przepisz w bazie ręcznie z tą samą wartością i napisz to w commicie.
