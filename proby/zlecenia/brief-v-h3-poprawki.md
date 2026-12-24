# Weryfikacja paczki obrażeń po H3 (tylko odczyt)
Gałęzie jedna na drugiej: fix/h3-a-ostatni-cios (ac2a2beb), fix/h3-b-wybuch (6c6a4603), fix/h3-c-cudze-trafienie (dc3d7b3b). Worktree z C: /home/user/SpinalTap/.claude/worktrees/agent-a633fcae68ae0a78d. Baza: origin/main.
Zlecenie autora: brief-h3-poprawki.md, raport: h3-poprawki-raport.md, opisy PR: pr-h3-{a,b,c}.md, wszystko w katalogu tego pliku. Projekt: docs/plany/projekt-funkcja-obrazen-h3-22-12.md w worktree rejestr-1374. Raport autora to twierdzenia do sprawdzenia, nie dowód.

Decyzje użytkownika: liczy się ostatni cios; wybuch to przestępstwo jak strzał; pancerz zmienia tylko wybuch (upadek bez zmian); trafiony przez obcego rozgląda się.

Oddziel werdykt dla każdego: G-1964, G-1172, G-1969, G-1966, G-1967, G-1968 (PRZYJĘTE / NIE PRZYJĘTE, z uwagą: blokuje czy nie).
Szukaj w szczególności:
1. Testy istniejące zmienione, żeby przeszły: m1, m4-contracts, m4-docks, reputation, fixtures/w3-cover-hall, e2e/w3-cover. Czy zmiana podaje sprawcę, bo tak działa gra, czy osłabia test? Czy w prawdziwej ścieżce gry sprawca zawsze jest podany?
2. Ostatni cios: auto bez Seki, ślizg, krwawienie albo trucizna po ciosie, dwa ładunki naraz, wróg dobijający wroga; nagroda, reputacja, zlecenia „zabij X” i licznik policji w każdym wypadku. Czy zlecenie da się skończyć, gdy cel zginie od cudzego auta?
3. Wybuch jako przestępstwo: bez świadka cisza; świadek z tyłu; zapis w kroku wybuchu i wczytanie: jedno zgłoszenie, nie zero i nie dwa. Wybuch ładunku, który podłożył ktoś inny.
4. Kamizelka przy wybuchu: raz czy dwa razy, trudność raz. Upadek bajt w bajt jak przedtem.
5. Rozglądanie po cudzym trafieniu: brak wiedzy o Seki; ktoś, kto już ją ściga, nie przerywa pościgu.
6. Determinizm i zapis: nowe pole komponentu a schemat zapisu; złoty hash bez zmian.
7. Czy A i B osobno są zielone (typecheck sim i testy zmiany), bo wejdą jako osobne PR-y.

Zasady: maszyna jest obciążona. VITEST_MAX_WORKERS=2, tylko pliki testów, których dotyka zmiana, najwyżej jeden typecheck naraz (najpierw `pgrep -f tsc`). Mutacje i testy na A i B rób we własnym tymczasowym worktree w katalogu tego pliku, potem go usuń. Nie edytuj worktree autora, nie wypychaj, nie zmieniaj rejestru. Raport do 1800 znaków, najpierw werdykty, potem dowody z plikiem i linią.
