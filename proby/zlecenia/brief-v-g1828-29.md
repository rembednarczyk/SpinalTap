# Weryfikacja: G-1828 (fazy PIT w czasie świata) i G-1829 (łańcuch zderzeń aut niezależny od kolejności id)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md. Szukaj powodów, żeby NIE przyjąć.
Zmiana: worktree /home/user/SpinalTap/.claude/worktrees/agent-a426248fb11d8ffec, gałąź worktree-agent-a426248fb11d8ffec, commity od 5e700f03 (f2abf2f3, 14771d7d G-1828; 9602d543 G-1829). Raport autora: scratchpad g1828-29-raport.md, bramki g1828-29-gates (0/7 padło). Wpisy: `python3 -I tools/rejestry/rej.py show G-1828` / `G-1829` / `G-1863`.
Sprawdź:
1. Dowód: nowe testy padają bez poprawki, przechodzą z nią (każdy glitch osobno).
2. G-1828: slowedPit przesuwa start fazy w fladze. Czy faza nie przeskakuje, nie cofa się, nie dryfuje przy wielu wejściach i wyjściach ze zwolnienia, przy zapisie i wczytaniu w środku fazy (schemat zapisu bez zmian?). Ważne: radiowozy z bryłą jadą z ctx.dt (G-1863), więc skręt PIT pod skanerem trwa teraz 1,2 s fizyki auta zamiast 0,6 s. Zmierz, czy PIT pod skanerem (skala 0,6) nadal działa jak w grze: kąt obrotu jej auta, czy radiowóz nie przekręca się i nie wjeżdża w nią mocniej niż przy skali 1. Jeśli zachowanie w grze się pogarsza, to powód do NIE PRZYJĘTE albo do warunku (np. G-1863 razem).
3. G-1829: dodatkowe przebiegi par (najwyżej n-1). Czy nie dublują zdarzeń zderzeń (dźwięk, obrażenia, przestępstwo), czy nie zmieniają ruchu ulicznego (sceny traffic z wieloma autami, kraksy łańcuchowe), koszt czasu kroku przy dużej liczbie aut (bench, jeśli jest), determinizm.
4. Złote hashe zgodne (hashes:check), progi testów w obie strony.
Kolizje: P2b2 (traffic-*) w toku, PR #1981 (police-block), #1982 (traffic-system). Nie edytuj kodu, nie pushuj, nie edytuj rejestru.
Werdykt PRZYJĘTE / PRZYJĘTE z zastrzeżeniami / NIE PRZYJĘTE, raport do 1500 znaków też w scratchpad v-g1828-29.md. Limit ok. 15 min pracy.
