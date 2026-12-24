# Brief B3c6d3 (ADR-0115): rozruch gry z częścią miasta, `prepare(at)` z `openMapTiles(port, at)`

Polecenie użytkownika z 10.12 dotyczy łańcucha Lublina B3c6. Scalone: B3c6d2 (#1608, policja nad częścią kafli), B3c6d1e kroki 1–6 (#1617, #1626, #1632, #1635, #1639, #1640; 12.12: `CONTENT_REACH` 101 → 71 par, na mapie pierścień Nabrzeża 9 z 16). Dziś rozruch gry to `installMapTilesAsync`, czyli `openMapTiles` bez punktu (wszystkie kafle). Ten krok uruchamia grę z kaflami wokół punktu startu albo zapisu, a reszta dochodzi przez `toEnter`. Wynik gry nad całym miastem (testy z wszystkimi kaflami) ma zostać równy main co do bitu.

## Start
- Gałąź `feat/mapa-kafle-b3c6d3` od `origin/main`. Main musi zawierać #1640: `git log origin/main --oneline | grep -E "1640"`.
- Przeczytaj:
  - ADR-0115: tabela kroków B3c (wiersze B3c6d, B3c7, B3c8), „Wykonanie (B3c6d2, 11.12)” (uwagi W1d, W2), „Uwagi dla B3c6d3 i B3c8” po krokach 4–6 B3c6d1e;
  - `docs/agenci-zasady.md` (zasady z 12.12: test granicy każdej stałej progowej z mutacją; wpisy rejestrów ostatnim commitem `docs:` na gałęzi);
  - w scratchpadzie (/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad): `k1639-raport.md` i `k1640-raport.md` (warunki kuratora na B3c6d3), `skala-b3c6d1e6-raport.md` (uwagi do B3c6d3), `v1640-raport.md`.
- Narzędzia przeglądu: `pnpm reach:equal origin/main`, `pnpm ring:edge origin/main [--points …] [--reach N]`.
- Zasady pracy:
  - Nie pushuj. Tylko nowe commity, bez amend i reset.
  - Conventional Commits po polsku, ze stopką (także w commicie scalenia):
    `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
    `Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM`
  - Main wciągasz tylko `git merge origin/main -m "…"` ze stopką. Nie używaj `pnpm merge:main` ani `tools/merge-main.sh`; tablice po merge przelicz osobno (`pnpm map:bake:terrain`, `pnpm map:bake`, `pnpm tables:check`).
  - Testy z katalogu głównego worktree, ciężkie przez `/home/user/bin/seki-heavy`.
  - Nie używaj `npx`; narzędzia repo przez `pnpm exec`.
  - Nie przełączaj gałęzi w cudzych worktree. Pracujesz tylko w swoim.
  - Bez `git stash`. `rm` tylko z pełną ścieżką.

## Zakres
1. **Pomiar przed.** Dla punktów START, QUAY, NABRZEZE, (2300; 240), Podzamcze (kładka podzamcze-2-0), Stare Miasto: kafle treści z `CONTENT_REACH`, kafle ruchu `wanted`, czas `prepare` i rozruchu (sesja bez renderera), liczba kafli w pamięci.
2. **Z5 (kurator k1613):** `prepare(at)` woła `openMapTiles(port, at)` bez własnego pierścienia. Test sesji przy START, NABRZEZE, QUAY, na Podzamczu, na Starym Mieście i przy (2300; 240) (k1639): treść = promień z `CONTENT_REACH`, ruch = `wanted`, zero odczytów duchów przy `setup` i 60 krokach, wysokość gracza w punkcie startu i w punkcie zapisu równa main, w tym zapis na kładce podzamcze-2-0 i na wiadukcie Zamkowej.
3. **Leniwe wysokości (k1639, k1640):** pierwszy odczyt wysokości (`lazyPlace`, `lazyHeight`, `placedLater`, `onGround`, `facadeNeon`, `stripsAt`) dopiero po wczytaniu całego wiersza `CONTENT_REACH`; brak kafla rzuca błąd z nazwą kafla, nigdy nie zapamiętuje wysokości zastępczej. Test z kaflem sąsiada wczytanym później: neon KARAOKE (554; −33,8) w 2_0 oraz rekwizyt `parked` M0 albo z myjni; wysokości równe main.
4. **Ekran błędu:** błąd ducha w czasie rozruchu nazywa kafel (test sesji z fałszywym portem, który nie oddaje jednego kafla).
5. **Ruch (W1d, W2):** pierścień rozruchu ruchu z `wanted`; `toEnter` co klatkę dociąga kafle; planer dronów nie czyta duchów (test 60 kroków bez odczytu ducha).
6. **Test granicy.** Każda nowa stała progowa albo promień ma test, który pada po poszerzeniu i po usunięciu strażnika (zasada 12.12); dowód mutacji w raporcie.
7. **Odłożone z przeglądów #1640 (zrób w tym PR):** popraw `tools/review-probes/README.md` (wiersze ok. 48, 54, 59: pamięć 94 m, zasięgi z `RENDER_READERS`, nie z tekstu źródła).
8. **Limit zakresu.** Ok. 25 plików. Jeśli za dużo, oddaj spójną część (np. Z5 i leniwe wysokości z testami sesji, bez ekranu błędu i dronów), resztę opisz w ADR jako B3c6d3b.

**Wzorce:** Unreal World Partition (streaming source i promień ładowania przy starcie), Spatial Partition (Nystrom), Lazy Load i Virtual Proxy (PoEAA, GoF), Fail Fast (Shore) dla brakującego kafla. Różnice opisz w ADR-0115, w nowej sekcji „Wykonanie (B3c6d3, 12.12)”.

**Poza zakresem:** zwalnianie kafli i pamięci (B3c8), strona GPS jako źródło ładowania (B3c7), dalsze zawężanie zasięgów (bariery 220 m, miejsca tłumu 150 m).

**Przegląd:** po weryfikatorze kurator topografii (rozruch i rozstawienie w punktach startu).

## Wynik gry równy main
- Złoty hash bez zmian. Nie aktualizuj go. Jeśli się zmienia, opisz to i zatrzymaj się.
- `hashes:check` zielony; test dwóch równych przebiegów Lublina zielony.
- `tables:check` zielony; `scan:diff origin/main report` bez nowych miejsc; orto 0; zapis bez zmian schematu (jeśli zmiana schematu jest konieczna, zatrzymaj się i opisz); pomosty 19.
- `pnpm reach:equal origin/main` równe.
- Świat po `setup` i po N krokach z wszystkimi kaflami równy main co do skrótu nad co najmniej trzema punktami; z częścią kafli równy main w obszarze wczytanym (opisz miarę).

## Testy
- Nowe testy dopisuj do istniejących plików, bo nowy plik przesuwa shardy CI (wyjątek tylko z uzasadnieniem w commicie).
- Testy krótkie (do 50% limitu). Miasto budujesz raz, w `beforeAll`. Limitów nie podnosimy.
- Każdy nowy test ma być czerwony na mutacji.
- Gdy zmieniasz test, który nie jest twój, wyjaśnij to w commicie i pokaż, że mutacja, która dawała czerwony wynik na main, nadal go daje.

## Bramki
typecheck, lint, depcheck; `tools/code-health`; `pnpm test:related`; `pnpm hashes:check`; złoty hash bez zmian; test dwóch przebiegów Lublina; `pnpm tables:check`; `pnpm orto:diff` (0); `pnpm scan:diff origin/main report`; `pnpm test:rerun sim core app persistence ui` (VITEST_MAX_WORKERS=2, przez seki-heavy); build; jeden spec e2e rozruchu (`pnpm e2e e2e/<spec>.spec.ts`, wybierz spec rozruchu albo smoke). Logi w `scratchpad/b3c6d3/`.

**Nie kończ pracy, dopóki każda bramka nie da wyniku. Nie kończ tury z „czekam na wynik”. Nie oddawaj raportu z miejscami do uzupełnienia. Zacommituj przed raportem.**

## Raport
Zapisz do `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/skala-b3c6d3-raport.md`. Jeśli zapis pliku się nie uda, oddaj cały raport w wiadomości końcowej. Ma zawierać:
- pomiar przed i po (kafle przy starcie w każdym punkcie, czas `prepare` i rozruchu, kafle w pamięci);
- spełnienie Z5 i warunków k1639/k1640 z dowodem (test i mutacja), wynik `reach:equal` i `ring:edge`;
- wzorce i różnice wobec nich;
- bramki z logami;
- czego nie sprawdzono; obszary cudze; uwagi do B3c7 i B3c8;
- wpisy rejestrów wykonane sam ostatnim commitem `docs:` (zasada 12.12): (a) backlog poleceniem `rej.py replace` po wpisie „B3c6d1e krok 6 gotowy” w akapicie „Cały Lublin” (dokładny, jednokrotny fragment z origin/main; jeśli wpis kroku 6 podaje gałąź, zmień na „PR #1640”); (b) odłożone dopiski przeglądu #1640: `bash /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v1640-rej.sh` i `bash /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/k1640-rej.sh` z katalogu głównego worktree (oba T-311); (c) własne wpisy T albo G, jeśli są;
- tytuł PR osobno i opis PR jako zwykły markdown, bez bloku kodu, zakończony stopką „🤖 Generated with [Claude Code](https://claude.com/claude-code)”, pusta linia, https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM;
- hash commitu.
