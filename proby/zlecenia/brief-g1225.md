# Brief: G-1225 (S4) normalna koła z różnicy centralnej czyta krawędź stopnia jako zbocze 31 st.

Repo /home/user/SpinalTap, gałąź `fix/g1225-kolo-na-krawezniku` od origin/main. Pracujesz w swoim worktree. Przeczytaj `docs/agenci-zasady.md` (zasady z 12.12: test granicy każdej nowej stałej progowej z mutacją, czyli poszerzenie i usunięcie strażnika dają czerwień; wpisy rejestru robisz sam ostatnim commitem `docs:`).

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1225 w docs/glitches.md (przeczytaj cały). Z G-1203: `groundNormal` (±0,25 m) przy kole 0,12-0,16 m od krawędzi stopnia 0,3 m daje normalną (-0,51; 0,86; 0); połowa nacisku sprężyny pcha auto w bok, auto stojące kołami jednej strony na krawężniku zsuwa się z niego w ok. 2 s. body-ground ma już minmod (G-1158 r4), koła nie. Minmod dla kół łamie dziś G-1198 r2 (zjazd z uskoku) i przejazd po leżącym (strike).

Najpierw sprawdź, czy glitch nadal występuje na main. Jeśli test przyjęcia przechodzi na main, nie zmieniaj kodu: dopisz test przyjęcia, commitem `docs:` przenieś G-1225 do archiwum z opisem, który PR go naprawił, i oddaj raport.

Kontekst: zawieszenie i normalna gruntu kół w `packages/sim/src/world/vehicle/` (szukaj `groundNormal`, minmod body-ground z G-1158), testy G-1158, G-1198, G-1203 i przejazdu po leżącym (`run-over*`, `strike-*`).

Pokrewne (nie naprawiaj, nie pogarszaj): G-1198, G-1203, G-1158, G-1234 (rozjazd auta po wczytaniu zapisu).

## Zadanie
1. Przyczyna z pomiaru: normalna koła i siła boczna przy krawężniku 0,2-0,3 m, przed i po; dlaczego sam minmod łamie G-1198 r2 i przejazd po leżącym.
2. Wzorzec z nazwą i źródłem (np. normalna styku koła z raycastu albo shapecastu koła, a nie z różnicy wysokości: Unity WheelCollider, PhysX vehicle SDK „sweep wheel”, Bullet btRaycastVehicle; limitery nachylenia typu minmod z metod skończonych objętości). Opisz różnice.
3. Test w istniejącym pliku (bez nowego pliku): test przyjęcia z rejestru (auto bez gazu na krawężniku 0,3 m, koła 0,1-0,2 m od krawędzi, przesunięcie w bok najwyżej 0,05 m w 5 s), trzy ziarna, mediana. Nowa stała progowa: test granicy z mutacją.
4. Warunki twarde (main i HEAD, tabele): testy G-1158, G-1198 (w tym r2), G-1203 i przejazdu po leżącym przechodzą; jazda po rampach P-1 i krawężnikach Krakowskiego bez nowych podskoków (pomiar); zapis i wczytanie deterministyczne, nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz, która reguła; decyduje użytkownik.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `pnpm test:rerun sim app` (VITEST_MAX_WORKERS=2, przez /home/user/bin/seki-heavy), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1225/.

Tylko nowe commity, bez amend/reset; nie pushuj; nie używaj npx, narzędzia repo przez pnpm exec; testy z katalogu głównego worktree; nie przełączaj gałęzi w cudzych worktree; bez `git stash`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1225-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele main/HEAD, dowód testu i mutacji, bramki, czego nie sprawdzono, hash commitu `docs:` z wpisami rejestru i gotowy opis do PR jako zwykły markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. W wiadomości końcowej skrót do 20 linii. Po polsku, bez myślników em.
