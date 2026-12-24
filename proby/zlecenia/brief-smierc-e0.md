# Brief: ADR-0119 E0: renderer trzyma zwłoki, które zostają w symulacji (`Transform.dead`)

Repo: /home/user/SpinalTap, własny worktree, gałąź `feat/smierc-e0` od origin/main (ADR-0119 scalony w #1458). Nie pushujesz. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/smierc-e0-raport.md, logi w scratchpad/smierc-e0/.

## Najpierw przeczytaj
- CLAUDE.md (reguły twarde, ADR-0046 testy, ADR-0031 rozmiary, migawka NPR, własność pakietów: `core/ports` to obszar Architekta, zmiana kontraktu opisana w ADR-0119).
- `docs/adr/0119-smierc-postaci-i-ciala.md` w całości, zwłaszcza §4 „Relacja z rendererem (E0, warunek E1)”, wiersz E0 w tabeli i akapit pod nią.
- ADR-0075 §4–§5, ADR-0090 (klipy śmierci), ADR-0118 (ragdoll potrąconego, `CharacterDeaths.lie`, `deathSink`).
- Kod: `packages/core/src/ports` (Transform, `struck`), `packages/sim` warstwa `presentation`/`RenderSync`, `packages/engine/src/renderer/character-deaths.ts`, `character-views.ts`, `ragdoll/`.

## Zakres (wiersz E0)
- `Transform.dead` w kontrakcie (core/ports): widok bytu, który zostaje w symulacji po śmierci.
- Engine: upadek i trzymanie pozy na widoku, który zostaje (bez `despawn`); dziś renderer zwalnia rig po 7,35 s.
- Sim `presentation`/`RenderSync` wysyła `dead` dla dzisiejszych zwłok (`corpseOf`: zabici w obezwładnieniu i zastrzeleni ogłuszeni).
- Ragdoll potrąconego trzyma spoczynek bez `despawn`.
- Bez zmian w regułach symulacji i zapisie: złoty hash i `SAVE_SCHEMA_VERSION` bez zmian (stan obrazu jest poza stanem gry). Jeśli `dead` musi trafić do zapisu, zatrzymaj się i opisz w raporcie.

## Testy (bez przeglądarki, ADR-0046)
- engine na NullEngine (wzór: `character-deaths.test.ts`, `car-leave-pose.test.ts`): widok z `dead` po 7,35 s nadal leży, biodra najwyżej 0,6 m od bytu; ragdoll potrąconego trzyma spoczynek bez `despawn`; test pada bez zmiany.
- Zmierz przesunięcie korzenia w klipach śmierci (ryzyko z ADR) i podaj liczby.
- Migawka NPR nie powinna się zmienić (scena bez zwłok). Jeśli się zmieni, nie aktualizuj bez opisu.
- Każdy nowy test krótki (bramka czasu: nowy test do 50% z 20 s).

## Wzorzec
Podaj w commicie i w ADR-0119 (sekcja „Wykonanie E0”): np. separacja stanu symulacji i prezentacji (Model–View, „Game Programming Patterns”: Component/Observer) i pula widoków z trzymaniem ostatniej pozy; czym się różnimy.

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy engine, app i sim, `pnpm hashes:check` (bez zmian), `tools/code-health`, `pnpm build`; e2e najwyżej `npr-perf` jako raport. Ciężkie komendy przez /home/user/bin/seki-heavy; vitest z katalogu repo.

## Commity
Conventional Commits po polsku, małe; stopka każdego commita (także merge):
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push, gołe `git stash`; `rm` z pełną ścieżką. Nie pushuj. Plik w `changelog.d/` (zwłoki leżą dłużej niż kilka sekund).

## Raport
Po polsku, wprost, bez myślników em: gałąź i SHA, commity, co zrobione, dowody (pada bez / przechodzi z), liczby przesunięcia korzenia, bramki z logami, czego nie sprawdzono (przeglądarka, telefon), znaleziska w formacie `rej.py g-new … --status zgłoszone`.
