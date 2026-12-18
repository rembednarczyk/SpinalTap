# Zasady pracy w repozytorium (ludzie i agenci)

Plik wejścia: tylko kieruje, szczegóły są w plikach z odsyłaczy (ADR-0121 (c), limit 4096 B, test `tools/code-health`). Pełny kontekst: `docs/seki-senshi-plan.md` (§11–13) i `docs/adr/`.

## Start nowej sesji
Sesja w chmurze nie pamięta poprzednich: trwałe jest tylko to, co wypchnięte. Praca w worktree bez pusha ginie z kontenerem, więc stan i decyzje zapisuj na bieżąco w rejestrze i backlogu. Na starcie (budżet głównej sesji 15 tys. tokenów):
1. sekcja „Teraz” z `docs/rejestry-indeks.md` (generuje `rej.py index`; pełne wpisy grepem po ID w rejestrach);
2. otwarte PR-y;
3. orkiestrator: sekcje „Zespół”, „Cykl” i „Szablon briefu” z `.claude/agents/orchestrator.md`, a lekcje grepem po temacie w `docs/agenci-kroki/lekcje-orkiestratora.md`.

## Własność pakietów
- Architekt: root, `docs/adr`, `packages/core/src/{ports,events,commands}`
- Core Domain: `packages/core` poza kontraktami
- Simulation / ECS: `packages/sim` poza `systems/ai`; AI / NPC: `packages/sim/src/systems/ai`
- Rendering / NPR: `packages/engine/src/{renderer,npr,effects}`; Physics & Controller: `engine/src/camera`; Input: `engine/src/input`; Audio: `engine/src/audio`
- Narrative: `packages/narrative`; UI / HUD: `packages/ui`; Persistence: `packages/persistence`
- Infra / Build: `packages/app`, `tools`, `.github`, konfiguracje w root; QA: `e2e`, testy przekrojowe

Zmiana w cudzym obszarze idzie przez zmianę kontraktu (port, typ zdarzenia, komenda) z ADR-em, jeśli zmienia granice.

## Reguły twarde (pełne brzmienie: `docs/reguly-twarde.md`)
- `core` nie importuje nic spoza siebie, `sim` tylko `core`, UI nie zna `engine` ani `sim` (ADR-0001).
- Babylon importuje wyłącznie `packages/engine/src/babylon.ts` (ADR-0001).
- W `core` i `sim` bez `any`, `Math.random`, `Date.now`, `performance.now`: losowość przez `RandomPort`, czas przez `ClockPort`.
- Kolejność systemów ECS tylko w `createSystems()` (ADR-0002).
- Plik do 500 linii, funkcja do 120, klasa do 20 metod z zapadką `tools/code-health` (ADR-0031).
- Zmiana schematu zapisu: wyższy `SAVE_SCHEMA_VERSION` i migracja z testem w `packages/persistence/src/migrations.ts`.
- Złoty hash `packages/sim/test/determinism.test.ts` zmieniasz tylko ręcznie (`vitest -u`), z regułą w commicie.
- Zmiana wyglądu NPR: nowa migawka `e2e/npr-perf.spec.ts`, obejrzana przed commitem.
- Tekst dla gracza w `i18n/{en,pl}`, `core` i `sim` trzymają klucze, baza `tools/i18n-scan` tylko spada (ADR-0056).

## Gdzie szukać (zadanie → plik)
- zasady agentów: `docs/agenci-zasady.md`, kroki: `docs/agenci-kroki/`
- decyzje użytkownika: `docs/decyzje.md` (grep po temacie); zamknięty backlog: `docs/backlog-archiwum.md`
- wzorzec przy propozycji, briefie i ADR-ze: `docs/agenci-kroki/wzorce.md`
- pomieszczenie, budynek, plac, karta: `docs/zasady-lokacji.md`
- topografia Lublina, kurator: nagłówek `docs/topografia.md`
- testy, e2e, limity czasu: ADR-0046 „Decyzja”, `docs/agenci-kroki/bramki.md`
- glitche, rejestr, skan, PR-y: ADR-0054 „Decyzja”, umiejętność `glitch-triage`

## Definition of Done
Zielone `pnpm gates` u autora (typecheck, lint, depcheck, testy powiązane, hashe, build); pełne testy pakietów (`test:rerun`, `test:coverage`) tylko w CI (decyzja 12.12); lokalnie najwyżej jeden spec e2e zmiany, pełne `pnpm test:e2e` w CI (PR gotowy od razu po oddaniu pracy, bo szkic nie uruchamia CI; weryfikator czyta wynik z CI). Zmiana widoczna dla gracza: plik w `changelog.d/`, nie edycja `CHANGELOG.md`. Zmiana tylko w dokumentacji (`docs/**`, `changelog.d/**`, `*.md`) nie uruchamia testów w CI, ani w PR, ani na main. Conventional Commits, małe zmiany.
