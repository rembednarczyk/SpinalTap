# Weryfikacja ponowna: ADR-0125 4b1, runda 2

Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md

Poprzedni werdykt: NIE PRZYJĘTE r1 (uwagi w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0125-4b.md, jeśli istnieje; pierwotny brief: brief-v-0125-4b.md w tym samym katalogu).
Blokada r1: kicks() porównywało prędkość bezwzględną z KICK_MIN_SPEED 4,5 m/s; z premiami (crash_night, light_step, kitsune_tendons, street_runner, lightweight) zwykły bieg osiąga 4,7 m/s, więc każdy cios był kopnięciem; odrzut też liczył się do prędkości.

Poprawka: commit 6f02e1be, gałąź feat/adr0125-etap4b, worktree /home/user/SpinalTap/.claude/worktrees/agent-ab7dff2f2c0b838c8. Raport autora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/0125-4b-raport-r2.md. Bramki autora: katalog 0125-4b-gates3 w scratchpadzie (7/7).

Sprawdź:
1. Blokada r1 usunięta: kicks() zależy tylko od posture.sprinting albo fall; flaga sprintu pochodzi z wejścia, nie z prędkości (prześledź wantedVelocity). Odtwórz: przywróć dawny warunek z prędkości i pokaż, że nowe testy melee-moves padają; z poprawką przechodzą.
2. Mutacje w docs/mutacje/adr0125-4b.json: każda pada (uruchom narzędzie mutacji repo, jeśli jest; inaczej ręcznie jedną).
3. Skutki uboczne: czy sprint można włączyć w miejscu (stojąc) i czy wtedy cios jest kopnięciem; czy NPC (gang, policja) korzystają z kicks() i co to dla nich zmienia; czy złoty hash się nie zmienił.
4. Czas nowych testów ≤ 50% limitu.
Nie powtarzaj pełnych bramek. Jeden plik testów naraz, VITEST_MAX_WORKERS=2, z korzenia worktree.

Werdykt (PRZYJĘTE / NIE PRZYJĘTE z uwagami, do 1500 znaków) zapisz do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v-0125-4b-r2.md. Nie edytuj kodu ani rejestru.
