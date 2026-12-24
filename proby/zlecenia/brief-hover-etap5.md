# Brief: ADR-0116 etap 5 (sim): wezwania radiowozów Tessenu

Repo: /home/user/SpinalTap, własny worktree, gałąź `feat/hover-etap5` od origin/main. Nie pushujesz. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/hover-etap5-raport.md, logi i sondy w scratchpad/hover-etap5/.

## Najpierw przeczytaj
- CLAUDE.md (reguły twarde, ADR-0046 testy, ADR-0031 rozmiary, zapis i migracje, złoty hash, topografia).
- `docs/adr/0116-hovercar-tessen-radiowoz.md` w całości: etap 5 („Wezwania (`sim`): graf pasów i A*, kierowca AI przez `DriveInput`, stany od `respond` do `return`, załoga, syrena i ustępowanie ruchu, zapis v56. Bramka: zapis w trakcie dojazdu daje ten sam przebieg.”), wiersz v56 w części o zapisie, uwagi „Syrena odłożona”, „Sześć patroli”, „Nieufny patrol nie zjeżdża z pasa”, „Deptaki i Stare Miasto” (§4), uwaga o alejce baru (wiersz T na powrót przez trawnik albo inne stanowisko).
- Stan po etapach 3–4 i G-1147: `packages/sim/src/world/police-patrol.ts`, `packages/sim/src/systems/traffic-system.ts` (`radiusOf`, patrol jako auto ruchu), przejęcie radiowozu (v55), `docs/glitches.md` G-1144, G-1145, G-1146 (patrol, RESYNC, szerokość).
- Raporty etapu 4: scratchpad/hover-etap4-raport.md, v1444-raport.md.

## Zakres
Etap 5 według ADR. Jeśli zakres przekracza ok. 25 plików albo jeden PR robi się ryzykowny, podziel (np. 5a: graf pasów i A* z kierowcą AI i stanami `respond`→`return` bez zapisu; 5b: zapis v56 z migracją i bramką „zapis w trakcie dojazdu daje ten sam przebieg”; 5c: ustępowanie ruchu i syrena jako zdarzenie bez dźwięku, bo nagrania brak) i opisz podział w ADR-0116. Zrób tylko pierwszą część, jeśli dzielisz.

## Wzorzec
A* na grafie pasów (Hart, Nilsson, Raphael 1968; Millington „AI for Games”), maszyna stanów jednostki (State, „Game Programming Patterns”), kierowca AI jako sterowanie przez ten sam `DriveInput` co gracz (Command). Opisz w ADR-0116, czym się różnimy.

## Lekcje repo
- Pola rekordu zawsze w literale (spread warunkowy dał dwie mapy V8 i spowolnił `lookAhead` w #1444).
- W gorących pętlach bez `lazyArray`/Proxy; sieć ruchu czytaj przez `traffic.ts` (fasada), nie `traffic-net.ts`.
- Leniwe miasto: nowy plik testu sesji buduje miasto w `beforeAll(buildCity, CITY_BUILD_MS)` (app) albo przejazdem w `beforeAll` (sim); nowy test do 50% z 20 s (bramka czasu).
- Testy z progami: mediana co najmniej trzech ziaren (3, 5, 9).
- Bez `Math.random`, `Date.now` w sim.
- Zmiana zapisu: `SAVE_SCHEMA_VERSION` (sprawdź, czy v56 nie jest już zajęte przez inny etap; ADR-0119 E1 też planuje wersję zapisu, więc weź następny wolny numer i zapisz to w ADR), migracja w `packages/persistence/src/migrations.ts` z testem.
- Złoty hash podłogi: aktualizuj tylko ręcznie (`vitest -u`) i napisz w commicie, która reguła go zmieniła.
- Zmiana tras albo przejazd przez trawnik w Lublinie: wiersz w `docs/topografia.md` (zrobi przegląd `topography-curator`).

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, testy sim/core/persistence i app, `pnpm hashes:check`, `tools/code-health`, `pnpm build`; e2e najwyżej spec zmiany. Ciężkie komendy przez /home/user/bin/seki-heavy; vitest z katalogu repo. Koszt kroku symulacji zmierz w parach (`bench:ab`) przy high i off.

## Commity
Conventional Commits po polsku, małe; stopka każdego commita (także merge):
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push, gołe `git stash`; `rm` z pełną ścieżką. Nie pushuj. Plik w `changelog.d/`.

## Raport
Po polsku, wprost, bez myślników em: gałąź i SHA, commity, co zrobione (i podział, jeśli był), dowody (pada bez / przechodzi z), liczby (koszt kroku, wersja zapisu, zmiana hasha z regułą), bramki z logami, czego nie sprawdzono, znaleziska w formacie `rej.py g-new … --status zgłoszone`.
