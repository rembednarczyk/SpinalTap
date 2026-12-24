# Brief: ADR-0121 E4, CLAUDE.md jako plik wejścia do 4 KB

Rola: feature-builder (dokumentacja + test w `tools/code-health`). Gałąź `docs/adr0121-e4-claude-md` od `origin/main`. Raport do orkiestratora do 2,5 tys. znaków, szczegóły w `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0121-e4-raport.md`.

## Cel
`CLAUDE.md` (dziś 9107 B) do najwyżej 4096 B, bez utraty żadnej reguły: każda reguła, która wychodzi z CLAUDE.md, ma jedno miejsce docelowe i jedną linię odsyłacza w CLAUDE.md. Do tego nowy „Start nowej sesji” i test rozmiaru.

## Wejścia
- `docs/adr/0121-kontekst-agentow-i-sesji.md`: sekcja „(c) CLAUDE.md jako plik wejścia i «Start nowej sesji»” (ok. linie 236-251), wiersze E4 i E5 w „Etapach” (ok. 302-303), „Wzorzec i różnice” (ok. 178-199). Reszty ADR-u nie czytaj.
- `CLAUDE.md` w całości.
- Miejsca docelowe, tylko nagłówki i fragmenty, do których dopisujesz (grep `^#`): `docs/zasady-lokacji.md`, `docs/topografia.md`, `docs/adr/0046-*.md`, `docs/adr/0054-*.md`, `docs/agenci-zasady.md` (rdzeń ma limit ok. 5 KB z E1: do rdzenia dopisuj tylko to, co musi tam być, resztę do `docs/agenci-kroki/`), `.claude/agents/orchestrator.md` (sekcje „Zespół”, „Cykl”, „Szablon briefu” i nagłówki „Lekcji z pracy”; całych „Lekcji” nie czytaj).
- `tools/code-health/` (README i istniejące testy, wzór testu rozmiaru i zapadki).
- Nie wczytuj: rejestrów, backlogu i archiwów w całości, innych ADR-ów.

## Zakres
1. CLAUDE.md zostawia: start sesji, tabelę własności, reguły twarde w skrócie, Definition of Done i tabelę odsyłaczy „zadanie → plik”. Sekcje „Lokacje i wnętrza”, „Topografia Lublina”, „Testy”, „Glitche” i „Wzorce i standardy” przenieś do miejsc z ADR-u (c); w CLAUDE.md po jednej linii odsyłacza. Reguły twarde (zależności pakietów, Babylon, `any` i losowość, kolejność systemów, god objecty, schemat zapisu, złoty hash, migawka NPR, i18n) zostają w skrócie, każda jedno zdanie z odsyłaczem do pełnej wersji.
2. „Start nowej sesji” według ADR-u (c): do czasu E5 `grep` statusów „w naprawie” i „w PR” w `docs/glitches.md` i sekcja „Następne” z `docs/backlog.md`; otwarte PR-y; dla orkiestratora sekcje „Zespół”, „Cykl” i „Szablon briefu” z `orchestrator.md`, a „Lekcje z pracy” przez grep po temacie. Budżet startu głównej sesji 15 tys. tokenów.
3. Limit pliku stanu orkiestratora (8 KB, historia w dzienniku) zapisz w `orchestrator.md` jedną linią (sam plik stanu jest poza repo, nie szukaj go).
4. Test rozmiaru w `tools/code-health`: CLAUDE.md najwyżej 4096 B. Test pada przy 4097 B i przy usunięciu strażnika (drugi przypadek na danych wzorcowych albo wstrzykniętej wartości). Komunikat mówi, co zrobić (przenieść sekcję i zostawić odsyłacz).
5. Tabela przeniesień w pliku raportu: każda reguła z dzisiejszego CLAUDE.md → nowe miejsce (plik i nagłówek) albo „zostaje w CLAUDE.md”. Sprawdź skryptem albo grepem, że każde zdanie z reguł twardych ma odpowiednik w nowym miejscu.
6. W ADR-0121 w „Etapach” pod E4 dopisz „Zrobione (12.12): …” z rozmiarem przed i po (bajty i ok. tokeny, przelicznik 1,6 znaku na token).

## Uwagi
- Wzorzec: ICM, „mały plik wejścia, który tylko kieruje” i „jedno miejsce na fakt, odsyłacz zamiast kopii” (Van Clief, McDermott, arXiv:2603.16021). Różnica: reguły twarde zostają w skrócie w pliku wejścia, bo agent bez nich może złamać kontrakt, zanim otworzy odsyłacz.
- Dwóch innych agentów pracuje równolegle: E2 (`tools/kontekst`, dopisuje do `docs/agenci-kroki/kontekst.md` i `package.json`) i E3 (`docs/mapa/auta`, jedna linia w `docs/agenci-kroki/kontekst.md` i w `.claude/agents/glitch-fixer.md`). Tych dwóch plików kroków i `package.json` nie zmieniaj. Gdy coś z CLAUDE.md pasuje do `kontekst.md`, wstaw to do innego pliku kroku albo nowego.
- Jeśli zasada w CLAUDE.md jest sprzeczna z miejscem docelowym, nie rozstrzygaj sam: zostaw wersję z CLAUDE.md, a sprzeczność opisz w raporcie.
- Treść zasad po polsku, bez myślników em i bez antytezy kontrastowej.

## Zasady
- Tylko nowe commity, bez amend i reset. Conventional Commits po polsku ze stopką z `docs/agenci-zasady.md`. Nie pushujesz.
- Bez npx, używaj `pnpm exec`. Testy uruchamiaj z katalogu głównego worktree. Nie przełączaj gałęzi w cudzych worktree.
- Bramki: `pnpm gates --out /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/adr0121-e4-gates` z pakietami dobranymi według `docs/agenci-kroki/bramki.md` (zmiana w tools i docs), czekanie `pnpm gates --wait`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.
- Limit zakresu ok. 25 plików. Kod gry bez zmian. Bez `changelog.d`.
