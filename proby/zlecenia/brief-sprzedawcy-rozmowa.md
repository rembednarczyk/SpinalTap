# Brief: sprzedawcy zaczynają od rozmowy, sklep jako linia dialogu

Rola: feature-builder. Prośba użytkownika 13.12: „Początek gry: rozmowa z Mori zawsze pokazuje sklep, nawet interakcja. Z nim zawsze zacznij od rozmowy i niech sklep będzie jako jedna z linii dialogowych. Zastosuj do wszystkich sprzedawców.” Gałąź `feat/sprzedawcy-rozmowa`, baza origin/main. Raport do 2,5 tys. znaków, też do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/sprzedawcy-raport.md`. Budżet startu 30 tys.

## Wejścia
- Interakcja z NPC i otwarcie sklepu: grep `shop|vendor|merchant|sklep|Mori` w packages/sim (komendy, interakcje), packages/narrative (dialogi), packages/ui (okno sklepu). Lista wszystkich sprzedawców z treści gry.
- ADR-y o dialogach i sklepie (grep -il "sklep\|dialog" docs/adr/*.md), `docs/decyzje.md` (grep Mori, sklep), zasady i18n (ADR-0056).

## Zadanie
1. Ustal, gdzie interakcja ze sprzedawcą otwiera sklep od razu (także na początku gry z Mori).
2. Interakcja z każdym sprzedawcą otwiera rozmowę. Wśród linii wyboru jest „Pokaż towar” (lub w charakterze postaci), która otwiera sklep; jest też linia wyjścia. Zachowaj istniejące rozmowy fabularne (questy, pierwsze spotkanie z Mori): sklep dochodzi jako linia, nie zastępuje ich. Tekst w `i18n/{en,pl}`, klucze w core/sim.
3. Zmiana granic pakietów (nowa komenda, zdarzenie) przez kontrakt w `packages/core/src/{ports,events,commands}` z krótkim ADR-em lub dopiskiem do istniejącego. Jeśli zmienia się zapis, wersja i migracja z testem; złoty hash: stop i raport.
4. Testy bez przeglądarki: każdy sprzedawca z listy zaczyna od rozmowy, linia sklepu otwiera sklep, wyjście zamyka. Jeden spec e2e albo zrzut rozmowy z Mori. Plik w `changelog.d/`.
5. `pnpm dowod`, mutacje, `pnpm gates --skip test:rerun`.

## Zasady
Tylko nowe commity, bez amend/reset. Bez npx (pnpm exec). Testy z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree. Nie pushuj. Commity po polsku ze stopką z `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/stopka.txt`. Nowe testy do 50% limitu w tempie main. Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
