# G-2206, G-1888, G-2067, G-2013: lokalna bramka widzi to, co pada w CI
Zasady: S/brief-rules.md. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/wybor, gałąź fix/wybor-testow z origin/main. Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2206` (tylko odczyt). Praca LEKKA, tylko `tools/**` i dokumentacja kroków; kodu gry nie ruszasz.

## Osobny commit i test na wpis
1. **G-2206 i G-1888 (S3, główne)** `tools/test-related/src/select.ts` bierze 40 najbliższych plików testów i wymaga dosłownej ścieżki pliku w teście.
   - Zacznij od danych, nie od pomysłu: z ostatnich ok. 100 przebiegów CI na PR-ach (`gh api`, tylko REST) wypisz czerwone testy jednostkowe (bez samej kontroli czasu) i dla każdego sprawdź, czy ówczesna zmiana wybrałaby go lokalnie. Tabela do raportu: ile padło, ile wybór pominął, dlaczego (limit 40, nazwa składana w działaniu, czytanie katalogu, plik-węzeł).
   - Naprawa ma złapać co najmniej 80 % pominiętych, a czas `test:related` na pięciu ostatnich gałęziach nie rośnie o więcej niż 20 %. Pomysły do sprawdzenia: limit według zapisanych czasów testów (`tools/test-time/data/file-times.json`) zamiast liczby plików; strażnicy limitów i budżetów (`toBeLessThan` na sumach siatki, `tools/perf-budgets.json`) zawsze w wyborze, gdy zmieniany jest ich katalog; testy, które czytają katalog, przypisane do katalogu.
   - Nie osłabiaj istniejących reguł wyboru; testy z `tools/test-related/test` zostają zielone bez zmiany oczekiwań (chyba że lista świadomie rośnie, opisz).
2. **G-2067 (S4)** suma opcji kodowania i wersji kodera KTX2 w manifeście wypieku, test porównuje ją z kodem; plików postaci nie wypiekasz od nowa, jeśli suma zgadza się z tym, czym były robione (ustal z historii; gdy nie da się ustalić, opisz i zostaw).
3. **G-2013 (S4)** miernik pól klas liczy pola odziedziczone z repozytorium; nowe linie bazowe tylko tam, gdzie liczby wzrosły przez poprawkę miernika, z listą w raporcie.

## Dowód
Test każdego wpisu pada bez poprawki. Mutacje docs/mutacje/wybor-testow.json z `--auto-linie`, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-wybor.md: pierwszy wiersz „Naprawia: G-…” tylko domknięte. Bez changelogu (gracz nic nie widzi). Dokumentacja: `docs/agenci-kroki/bramki.md`, w razie zmiany opcji `pnpm -s narzedzia --zapisz`.

## Kolizje
Nikt inny nie rusza `tools/test-related`, `tools/code-health/src` ani `tools/mesh-tools`. Rejestru nie edytujesz. Do GitHuba niczego nie zapisujesz (poza `--ci` mutacji).
