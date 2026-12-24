# Brief: G-1232 (S4) auto jadące prosto po płaskim dostaje stały przechył, ten sam dla lustrzanych startów

Repo /home/user/SpinalTap, gałąź `fix/g1232-przechyl-symetria` od origin/main. Pracujesz w swoim worktree. Przeczytaj `docs/agenci-zasady.md` (zasady z 12.12: test granicy każdej nowej stałej progowej z mutacją, czyli poszerzenie i usunięcie strażnika dają czerwień; wpisy rejestru robisz sam ostatnim commitem `docs:`).

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1232 w docs/glitches.md (przeczytaj cały). Sonda g1227-slad (agent G-1227): sedan i hatchback, start x ±0,013 i kurs ±0,02, przechył +0,0001..+0,0004 w 0,6 s przy gazie 0,5 w obu lustrzanych startach, a powinien mieć przeciwne znaki. Źródła nie ustalono (napęd, opony, kolejność kół). Samo niewidoczne, ale rozstrzyga, który narożnik pierwszy dotyka ziemi (rodzina G-1235: przewrotki na bok w niecce, lustrzane starty się rozjeżdżają).

Najpierw sprawdź, czy glitch nadal występuje na main. Jeśli test przyjęcia przechodzi na main, nie zmieniaj kodu: dopisz test przyjęcia, commitem `docs:` przenieś G-1232 do archiwum z opisem, który PR go naprawił, i oddaj raport.

Kontekst: fizyka auta w `packages/sim/src/world/vehicle/` (napęd, opony, zawieszenie, kolejność kół w pętli, sumowanie sił i momentów), testy `vehicle-*.test.ts`. Uwaga: równolegle czeka niewypchnięta gałąź G-1225 ze zmianą `wheelNormal` w `suspension.ts`; nie ruszaj normalnej gruntu koła.

Pokrewne (nie naprawiaj, nie pogarszaj): G-1225, G-1235, G-1236, G-1209, G-1227, G-1234 (rozjazd auta po wczytaniu zapisu).

## Zadanie
1. Przyczyna z pomiaru: lustrzane starty (x i kurs z przeciwnym znakiem) na płaskim, przechył i jego źródło krok po kroku; szukaj asymetrii w kolejności kół, kierunku sumowania, znaku stałej, momencie napędu albo oporu toczenia, przybliżeniu numerycznym (np. sumowanie w ustalonej kolejności bez kompensacji).
2. Wzorzec z nazwą i źródłem (np. symetria i niezmienniczość odbicia jako test fizyki, „mirror test”; kolejność całkowania wieloczłonowego, Gauss-Seidel z naprzemienną kolejnością, Catto, Box2D; sumowanie Kahana). Opisz różnice.
3. Test w istniejącym pliku (bez nowego pliku): test przyjęcia z rejestru (lustrzane starty dają przechył przeciwnego znaku z dokładnością 1e-6), trzy ziarna, mediana. Nowa stała progowa: test granicy z mutacją.
4. Warunki twarde (main i HEAD, tabele): testy G-1158, G-1198, G-1203, G-1209 (w tym r2), G-1227, G-1230, G-1235 i przejazdu po leżącym przechodzą; sonda niecki G-1235 (1440 przebiegów, 9 ziaren) bez wzrostu przewrotek; zapis i wczytanie deterministyczne, nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: zmiana kolejności sumowania może go zmienić. Nie aktualizuj go. Jeśli się zmienia, napisz, która reguła i o ile; decyduje użytkownik.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `pnpm test:rerun sim app` (VITEST_MAX_WORKERS=2, przez /home/user/bin/seki-heavy), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1232/.

Tylko nowe commity, bez amend/reset; nie pushuj; nie używaj npx, narzędzia repo przez pnpm exec; testy z katalogu głównego worktree; nie przełączaj gałęzi w cudzych worktree; bez `git stash`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1232-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele main/HEAD, dowód testu i mutacji, bramki, czego nie sprawdzono, hash commitu `docs:` z wpisami rejestru i gotowy opis do PR jako zwykły markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. W wiadomości końcowej skrót do 20 linii. Po polsku, bez myślników em.
