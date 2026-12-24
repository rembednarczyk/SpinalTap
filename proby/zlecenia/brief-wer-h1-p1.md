# Weryfikacja H1 P1 (G-1987, G-1988, G-1991, G-1992)
Worktree autora (tylko odczyt): /home/user/SpinalTap/.claude/worktrees/agent-a652ba2a83f0083e2, gałąź fix/h1-p1-podmiana, HEAD 49b40546. Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h1-p1-raport.md, opis PR-a: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pr-h1-p1.md, plan: /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/plany/plan-h1-reset-22-12.md, wpisy glitchy w docs/glitches.md tamże (rej.py show).
Zasady: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Bramek i pełnych testów nie powtarzasz, log autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h1-p1-gates. Jeden ciężki proces naraz, VITEST_MAX_WORKERS=2. Własną kopię do prób zrób przez git worktree add /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wer-h1p1 49b40546 i usuń po pracy.
Osobny werdykt PRZYJĘTE albo NIE PRZYJĘTE dla każdego glitcha. Sprawdź:
1. Test pada bez poprawki i przechodzi z nią (własnoręcznie, po jednej poprawce).
2. Wyjątek w każdym kroku podmiany (fromSnapshot, ink, prepare synchronicznie i jako odrzucona obietnica): czy stara gra zostaje w całości, razem z panelami, dźwiękiem, wejściem i zapisem; czy drugie wczytanie po błędzie działa.
3. NarrativeRuntime.loadState: czy przywracanie stanu nie gubi rozmowy w toku, zmiennych i obserwatorów ink, także przy dwóch błędach z rzędu.
4. Zamykanie paneli: czy każdy panel zamyka się dokładnie raz, w tym włamanie w trakcie i sklep z otwartą transakcją; czy ekran końcowy nie wraca; czy lista SESSION_PARTS ma strażnika na nowy panel.
5. Skutki uboczne: wyjście do tytułu, nowa gra, wczytanie w tej samej grze, przejazd metrem, pobudka z telefonem. Hash i schemat zapisu bez zmian.
Raport do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/wer-h1-p1.md i skrót do 1500 znaków w odpowiedzi.
