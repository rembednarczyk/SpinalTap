Zadanie: etap 2 generatora scen w metrze (ADR-0117 §6, §7, „Etapy” punkt 2). Etap 1 scalony 5.12 jako #1411 (41de52b7): fakty przejazdu, reguły `METRO_SCENES`, wybór `pickMetroScene`, zapowiedzi `metro_stop_<id>`, rozkład linii w czasie (`planRideLines`, `lineAt`), 16 scenek, okno pamięci 4.

Przeczytaj: ADR-0117 w całości (zwłaszcza §4–§7 i „Wykonanie (etap 1)”), ADR-0036 (scena wagonu), ADR-0040 (czynności postaci), ADR-0042 (stacje), ADR-0056 (i18n), ADR-0070 (reputacja), ADR-0112 (pogoda), ADR-0046, ADR-0031; wpis G-1119 w `docs/glitches.md`; raporty w /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad: metro-raport.md, metro-r2-raport.md, v1411-raport.md, v1411-r2-raport.md (uwagi do etapu 2); docs/agenci-zasady.md.

Gałąź `feat/metro-etap2` od origin/main:
`git fetch origin main && git checkout -b feat/metro-etap2 origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina, który zmienia `packages/sim/src/content/lublin`; nie ruszaj tych plików). Jeśli main pójdzie do przodu, scal `git merge -m "..." origin/main` ze stopką, nie `pnpm merge:main`. Nie pushuj.

## Zakres
1. **Obsada (kontrakt, §6).** Reguła dostaje `cast` (role mówiących: kod mówiącego z ink, archetyp, czynność ADR-0040). `MetroRideView` w core (`world/wave2.ts`, kontrakt `RenderPort.setMetroRide`) dostaje opcjonalne `cast: readonly MetroRider[]` (archetyp, czynność, miejsce z listy miejsc wagonu). App składa obsadę: każdy mówiący scenki plus 0–2 statystów zależnie od pory (noc pusto, ranek tłok), deterministycznie z ziarna przejazdu. Engine (`renderer/metro-plan.ts`, `metro-ride.ts`) tylko stawia obsadę; `ridersFor` zostaje jako zapas, gdy obsady brak. Zmiana `RenderPort` to kontrakt: dopisz w ADR-0117. Archetypy z §6 mapuj na istniejące modele postaci (modele gry przed własnymi pudełkami); jeśli archetypu nie ma czym pokazać, opisz to i użyj najbliższego istniejącego.
2. **G-1119 osobnym commitem** (pasażerowie bez broni w pozie z dobytą bronią): obsada stoi w pozach bez broni; test planu wagonu, który pada bez poprawki; `python3 -I tools/rejestry/rej.py g-status G-1119 "w PR (feat/metro-etap2)"` w tym commicie albo polecenie w raporcie.
3. **Treść (§7).** Scenek co najmniej 30 w ink en i pl (polski świadomie, klimat Lublina 2077 jak dotychczas: prawdziwe miejsca, frakcje Hebi, Tessen, Kagami, bieda obok techniki, humor, bez obraźliwych stereotypów): pora (noc, ranek), pogoda (ulewa, smog), czyny gracza po flagach (kurier Hebi, zakończenia aktów, wysoka i niska reputacja, heat), trasa (Nabrzeże i Tessen, Targ na Placu Zamkowym, Stare Miasto przy Bramie Krakowskiej), reklamy frakcji. Okno pamięci rośnie do 6, więc każda para stacji w obu kierunkach, przy każdej godzinie i pogodzie bez flag, ma mieć co najmniej 8 scenek do wyboru (test różnorodności z etapu 1 dostosuj). Każda scenka mieści się w `minRide` w obu językach razem z najdłuższą zapowiedzią celu.
4. **Uwagi z przeglądów #1411:** en podpisy PASAZER i PASAZERKA oba „Passenger” (`packages/ui/src/i18n/en/content.ts:182-183`): rozróżnij (np. „Passenger” i „Woman passenger” albo lepsze, opisz wybór); en scenka 7 „over the Trynitarska” brzmi jak ulica: popraw na nazwę wieży, jak po polsku.

## Testy i wzorce
- Testy, które padają bez zmiany: obsada zawiera każdego mówiącego scenki (test sesji bez renderera z fałszywym `RenderPort`, ADR-0046); statyści zależni od pory (noc najwyżej 0–1, ranek 2), deterministycznie z ziarna; obsada bez pozy z bronią (G-1119); różnorodność przy oknie 6; nowe scenki z flagami nie padają bez flagi.
- Test narracji: każda reguła wskazuje knot w en i pl, role mówiących z `cast` są w katalogu postaci w obu językach, a każdy mówiący w knocie ma wpis w `cast`.
- Jedno e2e metra lokalnie tylko, jeśli zmienia się migawka; zrzut wagonu z obsadą przed i po (`pnpm build`, zrzut z gry; obejrzyj przed commitem) dla nocy i ranka.
- Złoty hash podłogi bez zmian; schemat zapisu bez zmian (pamięć poza zapisem, jak w etapie 1).
- Wzorce: jak w etapie 1 (Ruskin, Short) i obsada jako „casting” ról storyletu (Emily Short, „Storylets: You Want Them”); opisz różnice w ADR-0117 („Wykonanie (etap 2)”).

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; `pnpm test:related`, potem testy core, narrative, app, ui, engine; `pnpm exec vitest run tools/code-health`; skan i18n; `hashes:check`; złoty hash bez zmian. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity; każdy, także commit scalenia, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków). Zmiana widoczna dla gracza: plik w `changelog.d/`.

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/metro-etap2-raport.md: obsada (kontrakt, archetypy i modele), G-1119 z dowodem, nowe scenki (pełny tekst en i pl z regułami), liczby kandydatów na trasach, testy z dowodem, zrzuty przed i po (ścieżki), czego nie sprawdzono, polecenia `rej.py`, gałąź, ścieżka worktree i SHA. Jeśli całość się nie mieści, zrób obsadę i G-1119 (2a), a treść do 30 (2b) zapisz jako plan w ADR.
