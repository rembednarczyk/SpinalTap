## Wspólne zasady (wszystkie trzy zadania optymalizacji, decyzja użytkownika 12.12 „Wdrażaj wszystkie 4 punkty”)
Kontekst: analiza kosztu tokenów autora (krok Lublina ok. 5 mln po wagach, B3c6d3 11,6 mln, naprawiacz glitcha 1,7-2,7 mln). Koszt tury rośnie z rozmiarem kontekstu, więc liczą się: liczba tur, rozmiar wyników poleceń, czekanie turami. Podział kosztu autora: czytanie kodu 38-48% (Lublin), sondy pisane od nowa 7-22%, czekanie na testy i czytanie logów 14-37%, bramki 8-25%. Skrypty analizy: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/tokeny/ (fazy.py, autor.py, top.py).

- Repo /home/user/SpinalTap; pracujesz w swoim worktree, gałąź od origin/main. Przeczytaj CLAUDE.md i docs/agenci-zasady.md. Wzorzec obok: tools/review-probes (reach:equal, ring:edge: narzędzie z README, testem i skryptem w package.json; porównanie z ref przez osobny worktree).
- Kod gry (packages/*) bez zmian: zmieniasz tylko tools/, package.json (skrypty), docs/ i .claude/ w zakresie swojego zadania. Złoty hash i testy pakietów bez zmian.
- Wyniki narzędzia mają być krótkie (tabela, liczby, lista odstępstw), pełne dane do pliku; to jest cel całej zmiany.
- Commity Conventional Commits po polsku ze stopką:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
- Tylko nowe commity, bez amend/reset; nie pushuj; nie używaj npx (narzędzia przez pnpm exec); testy z katalogu głównego worktree; ciężkie przez /home/user/bin/seki-heavy; nie przełączaj gałęzi w cudzych worktree; bez git stash; rm tylko z pełną ścieżką.
- Czekanie: długie polecenie puść raz w tle, potem jedna pętla `until` z odstępem 60-120 s w jednym wywołaniu z długim limitem (do 10 min), nie wiele tur `sleep 60; cat log`.
- Bramki: typecheck, lint, depcheck, code-health, test narzędzia, test:related, build. Nie kończ, dopóki każda bramka nie da wyniku; nie kończ tury z „czekam na wynik”.
- Raport do pliku z sekcjami: co zrobione, jak użyć (jedna linia na polecenie), pomiar (ile tur, czasu i znaków wyniku zajmuje użycie narzędzia wobec dawnej ręcznej sondy, na jednym realnym przypadku), czego nie sprawdzono, tytuł PR osobno i opis PR jako zwykły markdown bez bloku kodu, zakończony „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. Po polsku, bez myślników em. Skrót w wiadomości końcowej do 15 linii.
