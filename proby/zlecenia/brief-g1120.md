Zadanie: naprawa G-1120 według decyzji użytkownika 5.12 („Reguła w AI”). Po #1393 gra zaczyna się bez broni, a Hebi spoza swojego terytorium (para kuriera i ochroniarza m0 z `DISTRICT_M0_ACTORS` na podwórku za myjnią, 84 m na NE od kliniki, oraz `hebi-lookout` przy Alchemii) atakują nieuzbrojoną Seki przed rozmową z Kaito (`met_fixer`). Reguła: Hebi spoza swojego terytorium nie zaczynają walki z nieuzbrojoną Seki przed `met_fixer`; najwyżej ostrzegają (gest, zaczepka, wycelowanie bez strzału, jeśli takie zachowanie już jest; nowych animacji nie dodawaj). Po `met_fixer` walka jak dziś.

Przeczytaj: wpis G-1120 w `docs/glitches.md` (pomiar: agresja 17 m, strzał z 8 m, 3 m przez 10 s to ok. 52 HP); ADR-0019 (fale, gangerzy), ADR-0023 (obecność postaci według fabuły), ADR-0070 (reputacja), ADR-0113 (ucieczka), ADR-0046, ADR-0031; `packages/sim/src/systems/ai/ganger-*.ts` (percepcja, taktyka, drzewo zachowań, walka), jak członkowie terytoriów Hebi tolerują nową Seki dziś (to wzór, z którego warto skorzystać), skąd sim wie o fladze `met_fixer` i o broni gracza; docs/agenci-zasady.md.

Gałąź `fix/hebi-wobec-nieuzbrojonej` od origin/main:
`git fetch origin main && git checkout -b fix/hebi-wobec-nieuzbrojonej origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina). Nie pushuj.

## Zakres
1. Najpierw ustal i opisz w raporcie: jak dziś działa tolerancja członków terytoriów Hebi wobec nowej Seki i czy da się ją rozciągnąć na Hebi spoza terytorium; co znaczy „nieuzbrojona” (brak broni w slotach? broń w kaburze? broń w torbie?) i jaką definicję wybierasz z uzasadnieniem (preferuj: brak broni palnej w slotach i torbie, bo tylko wtedy gracz nie może się bronić); co się dzieje, gdy gracz zaatakuje pierwszy (pięścią, pałką, autem): wtedy reguła nie chroni i walka jest jak dziś.
2. Reguła w AI gangerów (`packages/sim/src/systems/ai`), deterministyczna, bez `Math.random` i zegara: Hebi spoza swojego terytorium przed `met_fixer` nie przechodzą do walki z nieuzbrojoną Seki; mogą ją obserwować i ostrzegać tym, co już mają. Reguła działa per frakcja i fabuła (dane), nie per identyfikator postaci, tak żeby objęła parę m0 i `hebi-lookout` bez listy wyjątków.
3. Po `met_fixer`, po pierwszym ataku gracza i przy uzbrojonej Seki zachowanie jak na main.
4. `rej.py g-status G-1120 …` po naprawie (`python3 -I tools/rejestry/rej.py`, w commicie poprawki); plik w `changelog.d/`.

## Testy i wzorce
- Test sesji albo sim (ADR-0046, krokowanie, nie zegar), który pada bez poprawki: nowa gra, Seki bez broni podchodzi na 3 m do kuriera m0 przed `met_fixer` i przez 10 s nie traci HP; to samo przy `hebi-lookout`. Testy, że po `met_fixer` i z bronią walka zaczyna się jak dziś, a gracz atakujący pierwszy dostaje walkę. Progi z mediany co najmniej trzech ziaren.
- Zmiana reguł symulacji: złoty hash podłogi w `packages/sim/test/determinism.test.ts` tylko ręcznie (`vitest -u`), jeśli się zmieni, z nazwą reguły w commicie; test dwóch równych przebiegów Lublina zielony. Testy, które używają pary m0 jako wroga od startu, zwykle dają graczowi broń albo `met_fixer`; jeśli któryś zmienia wynik, napraw jawnie (pomocnik testu), nie wyłączaj.
- Test tempa walki (ADR-0089) i W-3 bez zmian (sprawdź).
- Wzorzec: reguła w percepcji i ocenie zagrożenia AI (np. „threat assessment” i „rules of engagement” w AI wrogów; w grach z reputacją frakcji: wrogość zależna od stanu fabuły i uzbrojenia gracza, jak w Cyberpunk 2077 albo Fallout NV); u nas jako warunek w drzewie zachowań gangera. Opisz w raporcie, czym się różnimy.

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`; `pnpm test:related`, potem testy sim i app; `pnpm exec vitest run tools/code-health`; `hashes:check`; skan i18n bez nowych polskich literałów; każdy nowy test poniżej ok. 5 s; uwaga na kontrolę czasu testów w CI (ADR-0083).

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity (najpierw test, potem poprawka); każdy kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków), bez prettiera z domyślną szerokością.

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1120-raport.md: definicja nieuzbrojonej i reguła, wzorzec z różnicami, testy z dowodem (padają bez poprawki), złoty hash, czego nie sprawdzono, gałąź i SHA.
