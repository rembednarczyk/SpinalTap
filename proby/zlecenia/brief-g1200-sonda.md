# Brief: sonda G-1200 (glitch-hunter)

Cel: potwierdzić albo obalić G-1200 z `docs/glitches.md`: czy ciało ogłuszone ciosem albo strzałem na rampie P-1 (i innych bryłach nad gruntem) dostaje wysokość z samego `GroundField.heightAt` (grunt pod rampą, 2,6-6 m niżej) zamiast z nawierzchni rampy.

Wzorzec: test charakteryzacyjny (Feathers, „Working Effectively with Legacy Code”, rozdz. 13): najpierw zapisz, co kod robi dziś, potem oceń.

Kroki:
1. Przeczytaj wpis G-1200 i archiwalny G-1196 (`docs/glitches-archiwum.md`), żeby znać `sinkHeightAt`, `onFloor`, `runOverLying`.
2. Znajdź w `packages/sim` każdą ścieżkę, która kładzie ciało po ogłuszeniu (cios wręcz, strzał, rzut autem dla porównania) i skąd bierze wysokość.
3. Sonda na żywej symulacji (test sesji bez renderera albo test sim, `freeze` + `step`; mała podłoga testowa z bryłą-rampą wystarczy, jeśli Lublin się zawiesza). Uwaga: sonda weryfikatora v1546 na żywej symulacji w Alchemii się zawiesiła; nie czekaj w nieskończoność, ogranicz kroki.
   - ogłusz ciało ciosem i strzałem na rampie P-1 (albo jej odpowiedniku), zmierz |y ciała − nawierzchnia|;
   - sprawdź, czy auto przejeżdżające po rampie je najeżdża (`runOverLying`).
4. Wynik w formacie rejestru: potwierdzone (z liczbami i plikiem:linią źródła wysokości) albo obalone (z dowodem). Jeśli potwierdzone, podaj gotowe polecenie `g-status G-1200 ...` i propozycję testu przyjęcia.

Zasady:
- Nie edytujesz kodu produkcyjnego. Sondy w worktree, nie commitujesz ich; po pracy usuń.
- Testy uruchamiaj z katalogu worktree; ciężkie komendy przez `/home/user/bin/seki-heavy`.
- Limit ok. 30 min. Nie kończ, dopóki sonda nie da wyniku albo jasnego powodu, czemu nie może.
- Raport zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1200-sonda-raport.md`, odpowiedź krótko po polsku, bez myślników em.
