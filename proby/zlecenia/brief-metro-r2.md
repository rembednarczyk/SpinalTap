Zadanie: druga runda PR #1411 (generator scen w metrze, etap 1, ADR-0117; gałąź `feat/metro-generator-scen`, HEAD 1c2178db). Weryfikator przyjął zmianę, ale znalazł regres dla gracza: na main każda trasa losowała z 10 scenek, a teraz trzy trasy po 7 s (kanal>targ, targ>doki, doki>targ) zawsze grają scenkę z kotem, a trzy inne naprzemiennie 2 scenki. Wymóg z briefu „ta sama scenka nie wraca w kolejnych kilku przejazdach” nie działa z braku pasującej treści. Naprawiamy to w tym samym PR-ze, razem z lukami w testach.

Przeczytaj najpierw (w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): v1411-raport.md (uwagi 1–7, mutacje M6, M8, M13, M15), metro-raport.md, brief-metro-generator.md, metro-examples.txt; ADR-0117; docs/agenci-zasady.md.

Gałąź z origin, nowe commity na wierzchu:
`git fetch origin feat/metro-generator-scen main && git checkout -b feat/metro-generator-scen origin/feat/metro-generator-scen && pnpm install --offline`
Jeśli main poszedł do przodu, scal `git merge -m "..." origin/main` ze stopką (nie `pnpm merge:main`). Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli weryfikator i kurator PR #1412). Nie pushuj.

## Do zrobienia
1. **Różnorodność (uwaga 1, regres).** Każda para stacji w obu kierunkach, przy każdej porze i pogodzie bez flag, ma mieć co najmniej 4 scenki do wyboru, żeby okno pamięci (4) działało. Dodaj krótkie scenki mieszczące się w najkrótszym przejeździe (7 s, także polskie Nabrzeże z zapowiedzią 3,25 s, czyli ok. 70 znaków na całą scenkę), w ink en i pl, z regułami w `METRO_SCENES`; klimat Lublina 2077 jak dotychczasowe scenki (humor, bieda obok techniki, frakcje), bez nowych ról mówiących poza tymi, które już są w katalogu postaci, chyba że dodasz je w i18n en i pl. Test: dla każdej pary stacji w obu kierunkach, en i pl, kilku godzin i pogód kolejne przejazdy nie powtarzają scenki w oknie pamięci (zamiast jednej trasy shinsekai>doki); pada na 1c2178db.
2. **Luki w testach (uwaga 2).** Testy, które zabijają mutacje M6 (przy braku czasu wypada zapowiedź pośrednia, nie końcówka scenki: scenka gra w całości), M8 (mieszcząca się zapowiedź pierwszego przystanku stoi przed scenką) i M13 (MetroController pokazuje linie według `lineAt`/czasów skryptu, nie równego podziału; test sesji z fałszywym `RenderPort` albo kontrolera). Opisz w raporcie, które mutacje teraz padają.
3. **Drobne (uwagi 3–5, 7).** ADR §5: pamięć nie zeruje się przy nowej grze w tej samej karcie (dopisek albo zerowanie z testem, wybierz prostsze); ADR §1: poprawna ścieżka `app/src/controllers/metro-scenes.ts`; linie 97 i 139 w `packages/core/src/world/metro-scene.ts` do ok. 160 znaków; polskie „nad Trynitarską” wróć do „nad Wieżą Trynitarską”, jeśli się mieści, inaczej nazwa, która nie brzmi jak ulica.
4. Uwaga 6 (en „Passenger” dla obu ról) i obsada zostają na etap 2.

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; `pnpm test:related`, potem testy core, narrative, app, ui; `pnpm exec vitest run tools/code-health`; skan i18n (`tools/i18n-scan`); `hashes:check`; złoty hash bez zmian. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity (najpierw test, potem poprawka); każdy, także commit scalenia, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/metro-r2-raport.md: nowe scenki (en i pl, pełny tekst), liczba scenek do wyboru na każdej trasie przed i po, testy z dowodem (co pada na 1c2178db), mutacje M6, M8, M13 przed i po, czego nie sprawdzono, gałąź, ścieżka worktree i SHA.
