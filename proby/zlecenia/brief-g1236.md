# Brief: G-1236 (S4) odliczanie przewracania auta zaczyna od nowa po dotknięciu koła

Repo /home/user/SpinalTap, gałąź `fix/g1236-odliczanie-przewrotu` od origin/main (c181d77d lub nowszy). Pracujesz w swoim worktree. Przeczytaj `docs/agenci-zasady.md` (zasady z 12.12: test granicy każdej nowej stałej progowej z mutacją, czyli poszerzenie i usunięcie strażnika dają czerwień; wpisy rejestru robisz sam ostatnim commitem `docs:`).

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1236 w docs/glitches.md (przeczytaj cały). Auto przechylone i nieruchome czeka na przewrócenie (`watchOverturn` w `packages/sim/src/world/vehicle/righting.ts`, licznik `car.overturned`, próg `RIGHTING.wait`). Gdy koło na chwilę dotknie gruntu (`overturned()` zależy od `w.contact === null` przy LEAN) albo auto drgnie (STILL.v, STILL.w), licznik jest kasowany i auto stoi przechylone dłużej. Znalezione przy G-1204 (sonda zawis: van z uskoku 2 m przy kursie ±0,3), potwierdzone przez v1610.

Najpierw sprawdź, czy glitch nadal występuje na main (po G-1232, #1641). Jeśli nie, nie zmieniaj kodu: dopisz test przyjęcia, commitem `docs:` przenieś G-1236 do archiwum z opisem, który PR go naprawił, i oddaj raport.

Pokrewne (nie naprawiaj, nie pogarszaj): G-1158 (przewracanie, decyzja użytkownika 6.12 „leży, potem staje na koła”), G-1204, G-1209 (w tym r2), G-1235, G-1237, G-1239. Równolegle czeka niewypchnięta gałąź G-1225 (`wheelNormal` w `suspension.ts`); nie ruszaj normalnej gruntu koła ani kontaktu nadwozia.

## Zadanie
1. Pomiar: sonda zawis (van z 2 m, kurs ±0,3 i kilka innych zjazdów), przebieg licznika `overturned` krok po kroku, ile razy i dlaczego jest kasowany (który warunek: lying, prędkość, obrót), ile sekund auto stoi przechylone ponad `RIGHTING.wait`.
2. Wzorzec z nazwą i źródłem: histereza i odbijanie sygnału (debounce, przerzutnik Schmitta), okno łaski („coyote time”), integrator z upływem (leaky integrator) zamiast twardego kasowania. Opisz, czym się różnimy.
3. Poprawka minimalna w `righting.ts`: krótkie dotknięcie koła albo drgnięcie nie kasuje licznika; prawdziwe stanięcie na kołach nadal kasuje (auto, które stoi, nie może dostać przewrotu). Nowe pole stanu (np. czas od ostatniego „nie leży”) zgłoś w raporcie i dodaj do zapisu (`saved-cars.ts`) z testem zapisu i wczytania; jeśli zmienia schemat zapisu, opisz to przed dodaniem migracji (zgodnie z CLAUDE.md podbicie SAVE_SCHEMA_VERSION i migracja z testem).
4. Test w istniejącym pliku testów przewracania (bez nowego pliku): test przyjęcia, auto przechylone z krótkimi dotknięciami koła przewraca się po `RIGHTING.wait` plus okno, nie później; trzy ziarna, mediana. Nowa stała progowa: test granicy z mutacją (poszerzenie i usunięcie strażnika dają czerwień).
5. Warunki twarde (main i HEAD, tabele): testy G-1158 (wszystkie rundy), G-1198, G-1203, G-1204, G-1209 (w tym r2), G-1227, G-1230, G-1235 przechodzą; żadne auto stojące na kołach nie dostaje przewrotu (sonda: liczba przewrotów aut stojących = 0 na main i HEAD); zapis i wczytanie deterministyczne.
6. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz, która reguła i o ile; decyduje użytkownik.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `pnpm test:rerun sim app persistence` (VITEST_MAX_WORKERS=2, przez /home/user/bin/seki-heavy), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1236/.

Tylko nowe commity, bez amend/reset; nie pushuj; nie używaj npx, narzędzia repo przez pnpm exec; testy z katalogu głównego worktree; nie przełączaj gałęzi w cudzych worktree; bez `git stash`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1236-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele main/HEAD, dowód testu i mutacji, bramki, czego nie sprawdzono, hash commitu `docs:` z wpisami rejestru i gotowy opis do PR jako zwykły markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. W wiadomości końcowej skrót do 20 linii. Po polsku, bez myślników em.
