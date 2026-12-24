# Podział god objectów H9, krok a: focus.ts (packages/sim)
Zasady wspólne: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/brief-rules.md (przeczytaj najpierw). To refaktor bez zmiany zachowania: te same testy bez zmiany asercji, oba złote hashe bez zmian. Gałąź refactor/h9-focus od świeżego origin/main; zanotuj sha.
Źródło: /home/user/SpinalTap/.claude/worktrees/rejestr-1374/docs/plany/god-object-hunt-22-12.md (wiersz H9 i sekcja 4) oraz ADR-0031.
Stan dziś: focusId i focusPrompt pisze 9 plików, dialogueActive 8, talkingTo 4. Zapisy w sim: world/{cinema-seat,street-scenes,metro-ride,story-commands,hook-tracker,stage-tips,micro-events}.ts, systems/{sabotage-loud,interaction-system,combat-system}.ts. W aplikacji: controllers/wake-controller.ts:59 i session-loop.ts:116 (krok b, NIE w tym PR).
Zrób, osobnymi commitami:
1. Test spisujący dzisiejszy stan: dla każdego miejsca, które pisze te pola, stan czterech pól po zdarzeniu (także różnice, np. metro-ride i combat czyszczą rozmowę bez fokusu, street-scenes i hook-tracker otwierają ją bez talkingTo). Test przechodzi na kodzie sprzed zmiany.
2. Nowy packages/sim/src/world/focus.ts: setFocus, clearFocus, openTalk, endTalk (małe funkcje na SessionState). Zamiana zapisów w sim, z zachowaniem dzisiejszych różnic opisanych w komentarzu przy wywołaniu.
3. Strażnik: test, który nie pozwala pisać tych czterech pól w packages/sim/src poza focus.ts i stanem początkowym w context.ts.
Uwaga: ADR-0136 etap 3 potrzebuje endTalk wydzielonego z threaten. Nie zmieniaj threaten; nazwij funkcje tak, żeby obie się zmieściły, i napisz o tym w raporcie.
NIE w tym PR: typowany cel zamiast podpowiedzi (vehicle-system.ts rozpoznaje zamiar po TAKE_CAR_PROMPT), zapisy z aplikacji, poprawki błędów. Błąd znaleziony po drodze opisz w raporcie.
Kolizje: refactor/h3-deal-damage (strike.ts, combat-system, melee), fix/g1889-straznik-bez-wyjscia (systems/ai, street.ts), feat/adr0133-p2b2 (ruch uliczny), PR #2006 (cinema-seat.ts, metro-ride.ts, vehicle-system.ts: ich zmiana wejdzie na main przed twoją). Obejrzyj ich diff przed zmianą wspólnych plików.
Bramki: `pnpm gates` (VITEST_MAX_WORKERS=2, z korzenia worktree, timeout ≥ 3500 s, w tle); nowy worktree: najpierw `pnpm install --offline --frozen-lockfile`. Maszyna obciążona: jeden przebieg naraz. Mutacje najwyżej 15. Nie kończ, dopóki każda bramka nie da wyniku. Małe commity, bez pusha, bez changelogu, nie edytuj rejestru.
Raport do 1500 znaków też w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/h9-raport.md.
