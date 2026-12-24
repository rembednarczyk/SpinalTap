# Brief: G-1223 (S4) potrącony zsuwający się w ślizgu z krawędzi dachu spada skokowo w jednym kroku zamiast lotu

Repo /home/user/SpinalTap, gałąź `fix/g1223-spadek-z-krawedzi` od origin/main (2aa3da39 lub nowszy). Pracujesz w swoim worktree. Przeczytaj `docs/agenci-zasady.md` (zasady z 12.12: test granicy każdej nowej stałej progowej z mutacją; wpisy rejestru robisz sam ostatnim commitem `docs:`).

Stopka każdego commitu:
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM

## Glitch
Wpis G-1223 w docs/glitches.md. Z G-1220 (#1586): ciało w ślizgu przy krawędzi dachu spada w jednym kroku na niższą podłogę bez fazy lotu; odcinek toru między próbkami tnie róg bryły. Miejsca: dach pawilonu Shinsekai A (65,5; 28,4) a7 i daszek w Alchemii (415; 25) a4, 90 km/h somersault, ziarno 207.

Najpierw sprawdź, czy glitch nadal występuje na main: od zgłoszenia scalono G-1215 (#1624), G-1216 (#1627), G-1219 (#1630), G-1221 (#1634, `stepDown`, `DUCK`) i G-1222 (#1638, podłoga wąskiego wierzchu z brył w promieniu BESIDE także poza sklepieniem). Jeśli test przyjęcia przechodzi na main, nie zmieniaj kodu: dopisz test przyjęcia (pilnuje stanu), commitem `docs:` przenieś G-1223 do archiwum z opisem, który PR go naprawił, i oddaj raport.

Kontekst: `packages/sim/src/world/vehicle/strike.ts`, `strike-track.ts`, `strike-run.ts`; testy `strike-solid-top.test.ts`, `strike-bank.test.ts`, `strike-ceiling-wall.test.ts` i pokrewne.

Pokrewne (nie naprawiaj ich tu, nie pogarszaj): G-1224 (engine, ragdoll), G-1247, G-1248, G-1249, G-1250, G-1252.

## Zadanie
1. Przyczyna z pomiaru: tor rzutów z rejestru krok po kroku przy krawędzi (wysokość pleców, podłoga pod środkiem, faza ślizg/lot); gdzie i dlaczego ślizg nie przechodzi w lot.
2. Wzorzec z nazwą i źródłem (np. przejście chodzenia w spadanie przy utracie podłogi: Unreal CharacterMovementComponent, PhysWalking → StartFalling, „ledge/perch”; ciągłe wykrywanie kolizji odcinka między próbkami, Ericson RTCD 5.3/9). Opisz różnice.
3. Test w istniejącym pliku (bez nowego pliku): test przyjęcia z rejestru (spadek z krawędzi jako lot, najwyżej 0,5 m w dół na krok), mediana co najmniej trzech ziaren. Jeśli dochodzi stała progowa, test granicy z mutacją: poszerzenie i usunięcie strażnika dają czerwień.
4. Warunki twarde (main i HEAD, tabele):
   - sondy przemiatania Alchemia (2960) i r2 (16960), wylot rampy P-1, Zamek, Shinsekai A, W-3: ciała w bryle i pod terenem 0, zawieszone bez wzrostu, ciosy bez wzrostu;
   - testy G-1197, G-1199, G-1205, G-1206, G-1213..G-1216, G-1219..G-1222 przechodzą;
   - zapis i wczytanie w trakcie lotu deterministyczne; nowe pole stanu zgłoś przed dodaniem.
5. Złoty hash w packages/sim/test/determinism.test.ts: nie aktualizuj go. Jeśli się zmienia, napisz, która reguła; decyduje użytkownik.
6. Rzuty, których wynik się zmienia, wypisz z liczbami (cios, ryzyko śmierci przed i po).

## Rejestr
W ostatnim commicie `docs:` poza wpisami G-1223 dodaj odłożony wpis weryfikatora v1638 (decyzja 12.12: dopiski przeglądu idą w następnym PR zmiany). Polecenie, uruchom z katalogu głównego worktree: `bash /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1638-rej.sh`. Wpis dostanie kolejny wolny numer; podaj go w raporcie.

## Bramki (każda musi dać wynik, zanim skończysz)
pnpm typecheck, pnpm lint, pnpm depcheck, code-health, pnpm test:related, `pnpm test:rerun sim` (VITEST_MAX_WORKERS=2, przez /home/user/bin/seki-heavy), pnpm hashes:check, pnpm build. Logi do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1223/.

Tylko nowe commity, bez amend/reset; nie pushuj; nie używaj npx, narzędzia repo przez pnpm exec; testy z katalogu głównego worktree; nie przełączaj gałęzi w cudzych worktree; bez `git stash`. Nie kończ, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”.

## Raport
/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1223-raport.md: przyczyna z pomiaru, wzorzec, zmiana, tabele sond main/HEAD, dowód testu i mutacji, bramki, czego nie sprawdzono, hash commitu `docs:` z wpisami rejestru (g-status „w PR”, g-note, wpis z v1638) i gotowy opis do PR jako zwykły markdown, bez bloku kodu i bez linii „Tytuł:” (tytuł osobno), zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM. W wiadomości końcowej skrót do 20 linii. Po polsku, bez myślników em.
