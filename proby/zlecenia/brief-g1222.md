# Brief: G-1222 (S4) poza sklepieniami wąski próg nie trzyma potrąconego ciała

Repo /home/user/SpinalTap, gałąź `fix/g1222-prog-poza-sklepieniem` od origin/main. Pracujesz w swoim worktree. Przeczytaj `docs/agenci-zasady.md` (zasady z 12.12: test granicy każdej nowej stałej progowej z mutacją; wpisy rejestru robisz sam ostatnim commitem `docs:`).

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1222 w docs/glitches.md. Z G-1213 runda 2 (#1580): w sklepieniu foothold `strikeWorld.floor` bierze bryły w promieniu 1 m (BESIDE), poza sklepieniami tylko bryły nad punktem, więc ciało na progu 0,25 m spada na teren tuż pod nim; ruch pieszych uznaje taki próg.

Najpierw sprawdź, czy glitch nadal występuje na main: od zgłoszenia scalono G-1215 (#1624, podparcie leżącego ciała: wierzch co najmniej 0,5 m albo wąski wierzch z podłogą obok), G-1216 (#1627, `roomOver`), G-1219 (#1630, `hitSteep`/`SlideClimb`), a G-1221 (#1634, `stepDown`, `DUCK`) może być już scalony. Jeśli test przyjęcia przechodzi na main, nie zmieniaj kodu: dopisz test przyjęcia (pilnuje stanu), commitem `docs:` przenieś G-1222 do archiwum z opisem, który PR go naprawił (`rej.py g-archive` albo g-note, gdy numeru nie znasz), i oddaj raport.

Kontekst: `packages/sim/src/world/vehicle/strike.ts`, `strike-track.ts`, `strike-run.ts`, `run-over.ts`; testy `strike-solid-top.test.ts`, `strike-bank.test.ts` i pokrewne.

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1223, G-1224, G-1247, G-1248, G-1249, G-1250.

## Zadanie
1. Przyczyna z pomiaru: rzuty na próg 0,25 m z podestem obok poza sklepieniem (znajdź takie miejsca w mieście albo zbuduj układ syntetyczny jak w `strike-ceiling-wall`); gdzie ciało spoczywa na main i dlaczego.
2. Wzorzec z nazwą i źródłem (np. zapytanie o podporę w promieniu postaci: Unreal CharacterMovementComponent FindFloor z kapsułą, „ledge detection”; Box2D/Bullet sweep z promieniem). Opisz różnice.
3. Test w istniejącym pliku (bez nowego pliku): test przyjęcia z rejestru, mediana co najmniej trzech ziaren. Jeśli dochodzi stała progowa (np. promień podpory), test granicy z mutacją: poszerzenie i usunięcie strażnika dają czerwień.
4. Warunki twarde (main i HEAD, tabele):
   - sondy przemiatania Alchemia (2960) i r2 (16960), wylot rampy P-1, Zamek, Shinsekai A, W-3: ciała w bryle i pod terenem 0, zawieszone na wąskim wierzchu bez wzrostu, ciosy bez wzrostu;
   - testy G-1197, G-1199, G-1205, G-1206, G-1213, G-1214, G-1215, G-1216, G-1219, G-1220, G-1221 przechodzą;
   - zapis i wczytanie w trakcie lotu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz, która reguła; decyduje użytkownik.
6. Rzuty, których wynik się zmienia, wypisz z liczbami (cios, ryzyko śmierci przed i po).

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `test:rerun sim` (VITEST_MAX_WORKERS=2, przez /home/user/bin/seki-heavy), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1222/.

Tylko nowe commity, bez amend/reset; nie pushuj; nie używaj npx, narzędzia repo przez pnpm exec; testy z katalogu głównego worktree; nie przełączaj gałęzi w cudzych worktree; bez `git stash`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1222-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu i mutacji, bramki, czego nie sprawdzono, hash commitu `docs:` z wpisami rejestru (g-status „w PR”, g-note, ewentualne g-new) i gotowy opis do PR jako zwykły markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. W wiadomości końcowej skrót do 20 linii. Po polsku, bez myślników em.
