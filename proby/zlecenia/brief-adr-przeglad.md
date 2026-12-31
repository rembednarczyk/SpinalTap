# Przegląd aktualności otwartych ADR-ów (polecenie użytkownika 31.12)
Użytkownik: „Sprawdź aktualność adrów w kolumnach do zrobienia i w toku - wydaje mi się, że niektóre decyzje mogą być już nieaktualne albo wymagają updatu pod najnowsze decyzje”.

Tylko czytasz. Repo: /home/user/SpinalTap/.claude/worktrees/rejestr-1374 (main plus najnowsza dokumentacja). Nic nie edytujesz, nie uruchamiasz testów, buildów ani przeglądarki; maszyna jest zajęta przez inne prace. Wolno: grep, git log, git show, `gh api` do odczytu PR-a.

## Co sprawdzasz w każdym ADR-ze
1. **Decyzje użytkownika od 22.12**: docs/decyzje.md od wiersza 561 do końca (przeczytaj w całości, to jest wzorzec) i docs/plany/{kolejka-adr-22-12,przeglad-adr-22-12,karta-wizji,elewacje-2077,seki-wzor-29-12,brama-krakowska}.md po temacie. Czy treść ADR-u (Decyzja, Wartości, Etapy, Pytania, Czego nie wiadomo) mówi coś innego niż nowsza decyzja? Nowsza decyzja użytkownika wygrywa.
2. **Kod na main**: czy etap opisany jako „do zrobienia” jest już zrobiony (cały albo w części, inną drogą), czy pliki, nazwy, liczby i zależności z tabeli jeszcze istnieją. Sprawdź w kodzie, nie po tytule PR-a.
3. **Inne ADR-y**: czy ten sam zakres przejął inny ADR (np. generator postaci 0132 a 0076, 0086; pełna moc 0143 a 0062, 0084, 0142, 0068), czy dwa ADR-y sobie przeczą, czy ADR ma już tylko resztkę, którą lepiej przenieść gdzie indziej.
4. **Sens etapu dzisiaj**: etap, którego powód zniknął (glitch zamknięty, funkcja usunięta, wygląd zastąpiony nowym). Proponujesz skreślenie tylko z dowodem.

## Zasady dowodu
- Każda uwaga ma dowód: plik i wiersz, cytat decyzji z datą albo numer PR-a. Bez dowodu wpisz ją jako „niepewne”.
- Nie zmieniasz decyzji użytkownika. Gdy aktualizacja wymaga wyboru użytkownika, formułujesz pytanie: jedno zdanie, prostym językiem, z zaleceniem i z tym, co gracz zobaczy.
- Rozróżniasz: **poprawka tekstu** (stan, numery, zrobione etapy: orkiestrator zrobi bez pytania) i **zmiana decyzji** (idzie do użytkownika).
- Nie zgłaszasz stylu, literówek ani przestarzałych numerów wierszy kodu, jeśli etap dalej da się wykonać.
- Etapy, które są aktualne, tylko policz; nie opisuj ich.
