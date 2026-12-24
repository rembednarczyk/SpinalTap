Zadanie: poprawki rundy 2 PR #1427 (potrącenia pieszych, etap 1, ADR-0118) po weryfikacji NIE PRZYJĘTE. Raport weryfikatora: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1427-raport.md (sondy: v1427-sonda.test.ts.txt). Raport autora rundy 1: potracenia-raport.md. Decyzja użytkownika: docs/decyzje.md „Potrącenia pieszych z fizyką (5.12)”.

Gałąź `feat/potracenia` (HEAD 0883eded, wypchnięta). W swoim worktree: `git fetch origin feat/potracenia && git checkout -B feat/potracenia origin/feat/potracenia && pnpm install --offline`. Commity na tej gałęzi; nie pushuj (zrobi to orkiestrator). Ciężkie komendy przez /home/user/bin/seki-heavy. Maszynę dzieli agent Lublina (`packages/sim/src/content`, `lublin`), nie ruszaj tych plików.

## Do poprawy (każda z testem, który bez poprawki pada)
1. **Stojące auto „przejeżdża” leżącego (sim).** `run-over.ts`, `runOverLying`/`wheelOver` (ok. l. 112–152): cios koła bez progu prędkości i ruchu koła; sonda E weryfikatora: stojący sedan, oś leżącego pod kołem 0 → 8/8 `VehicleRanOverBody`, 3/8 zabitych, z kierowcą graczką „assault,murder”. Cios tylko od koła, które się toczy po ciele (próg prędkości koła i przemieszczenie koła nad osią ciała w tym kroku), jeden na przejazd jak dziś. Test: stojące i śpiące auto obok/na leżącym nie daje zdarzenia ani przestępstwa; przejazd z prędkością daje jak dziś.
2. **Potrącony mieszkaniec tłumu to stojąca kukła (obraz).** `promote` robi z mieszkańca tłumu cel potrącenia, ale widok zostaje `kind: "crowd"`, a `crowd-views.ts` `update` czyta tylko pozycję, yaw, speed i crouch. Najprościej: przy `promote` (stanie się pełną postacią) widok przechodzi na `npc` jak przechodzień tła (ADR-0040), żeby renderer widział `car`/`struck` i upadek tak samo jak u innych potrąconych; inaczej crowd-views musi czytać `struck` i leżenie. Test sesji (app, fałszywy RenderPort) albo test widoku: po potrąceniu deskryptor/Transform mieszkańca niesie pozę potrącenia i leżenie, a zabity pada, nie znika.
3. **Zabity potrącony wstaje i pada drugi raz (obraz, wniosek z kodu).** Po `rest.t` death-system usuwa byt; renderer odpala `CharacterDeaths.fall`, a `poseDeathFromClip` bierze klip śmierci od t = 0 (pozycja stojąca) przy korzeniu przesuniętym o `CLIP_SIDE` 1,63 m. Najpierw potwierdź (test widoku albo jeden zrzut), potem: zabity po potrąceniu zostaje w pozie leżenia z toru (śmierć bez klipu upadku, albo klip od końca), w miejscu spoczynku. Test.
4. Drobne z raportu (tanie): koło uderza też postać we wstawaniu, a nadwozie przez nią przenika (jeśli tanie, ogranicz cios do faktycznego leżenia; inaczej opisz w ADR); spoczynek 0,10 m nad `ground()` (liczony z `driveHeightAt`): wyrównaj do `ground()` albo opisz.

Nie zmieniaj teraz zachowania zwłok (ciało zabitego potrąconego w sim): to pytanie do użytkownika, rozstrzygnie je osobna zmiana.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; testy sim, core, app, engine; `hashes:check`, złoty hash (jeśli się zmieni, ręcznie i z regułą w commicie). Test z progiem: mediana co najmniej trzech ziaren. Wzorce i różnice dopisz do ADR-0118 (sekcja „Runda 2 po weryfikacji”).

## Commity i raport
Conventional Commits po polsku, bez `wip`, małe commity; każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami.
Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/potracenia-r2-raport.md: co poprawione, dowody (pada/przechodzi), bramki, czego nie sprawdzono, ścieżka worktree, SHA.
