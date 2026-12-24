# Podział god objectów H3: jedna funkcja obrażeń dealDamage (packages/sim)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). Projekt, tabela miejsc i uwagi recenzentów: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h3-projekt.md (uwagi recenzentów wygrywają z projektem). Baza origin/main; zanotuj sha i sprawdź numery linii.
CZĘŚĆ 1 (ten PR): commity 1–5 z projektu, bez zmiany zachowania. Złoty hash i asercje istniejących testów bez zmian.
Test z commita 1 powstaje na kodzie sprzed zmiany i uzupełnia projekt o uwagi:
- strzał, cios i wybuch w ogłuszonego: ai.alerted zostaje false w chwili zdarzenia;
- strzelba z bliska w cel z 1 HP: kilka DamageDealt w jednym kroku, także po 0 HP; cel bez ai: liczba napaści;
- śmiertelne potrącenie jej autem: znaczniki startowe nałożone ponownie po VehicleRanOver, przed spoczynkiem ciała;
- auto bez niej za kierownicą: śmierć wymuszona, lastHitBy przy krytycznym DamageDealt i przy EntityKilled;
- koło na ciele z 1 HP: dokładnie jedno DamageDealt (1, krytyczne), potem EntityKilled.
Pole assault nazwij od tego, co robi (np. noteAssault): obalenie zgłasza napaść samo, z id ciała, więc podaje false. keepKiller opisz numerami G-1172 i G-1964. Każdy wiersz tabeli ma padać po usunięciu swojego kroku (mutacje, najwyżej 20).
NIE w tym PR (decyzje użytkownika 22.12, osobne zlecenie): sprawca i styl według ostatniego ciosu (G-1964, G-1172, G-1969), wybuch jako przestępstwo (G-1966), wybuch z pancerzem i trudnością (G-1967), cudze trafienie = rozgląda się (G-1968).
Kolizje: gałęzie agentów fix/g1933-wsiadanie i feat/adr0133-p2b2 dotykają sim; sprawdź ich diff wobec strike.ts, run-over.ts i movement-system.ts.
Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, ≥ 3500 s); nowy worktree: najpierw `pnpm install --offline --frozen-lockfile`. Maszyna jest obciążona: jeden przebieg naraz. Nie kończ, dopóki każda bramka nie da wyniku. Małe commity, bez pusha, bez changelogu, nie edytuj rejestru. Potem weryfikator.
Raport do 1500 znaków też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h3-raport.md.
