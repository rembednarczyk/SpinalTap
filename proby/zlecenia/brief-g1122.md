Zadanie: naprawa G-1122 według decyzji użytkownika 5.12 („Latarnia na murku”, docs/decyzje.md). Zgłoszenie ze zdjęciem schodów pod Zamkiem Lubelskim: gdy latarnia wypada na linii murku, w grze latarnia ma pierwszeństwo (murek ustępuje albo latarnia stoi w nim). W prawdziwym Lublinie latarnia jest w takim miejscu krótsza i stoi na murku (cokół na koronie balustrady schodów, słup niższy niż latarni na chodniku). Reguła: latarnia na linii niskiego murku nie przerywa go, tylko stoi na jego koronie w krótszej wersji z cokołem.

Przeczytaj: wpis G-1122 w `docs/glitches.md` (test przyjęcia); `docs/zasady-lokacji.md` (komiksowy realizm, modele gry przed pudełkami, rysunek i bryła o tym samym kształcie); `docs/topografia.md`; ADR-0042 (OSM i NMT), ADR-0046, ADR-0031, ADR-0054; docs/agenci-zasady.md.

Gałąź `fix/latarnia-na-murku` od origin/main:
`git fetch origin main && git checkout -b fix/latarnia-na-murku origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina, który zmienia treść ulicy per kafel w `packages/sim/src/content/lublin`: `props.ts`, `roads.ts` i bariery tłumu; unikaj przepisywania tych plików, jeśli możesz zmienić regułę w generatorze, a jeśli musisz, opisz konflikt w raporcie). Nie pushuj.

## Zakres
1. **Najpierw ustal i opisz w raporcie:** gdzie dziś rozstrzyga się spotkanie latarni z murkiem (generator mebli i barier w `tools/osm-import`, np. props-gen i bariery; treść `lublin`; model latarni w engine mapcity, np. `prop-lamps`); co dokładnie dzieje się na schodach pod zamkiem (murek przerwany? latarnia w murku? latarnia przesunięta?) ze zrzutem; ile latarni w całym mieście wypada na linii murku (policz, z rozbiciem na rodzaj murku i wysokość).
2. **Reguła:** dla murków niskich (próg ok. 1,2 m, uzasadnij z danych: balustrady schodów, murki oporowe, ogrodzenia murowane) latarnia na linii murku stoi na jego koronie, z cokołem, słup krótszy o wysokość murku (całkowita wysokość punktu światła jak u zwykłej latarni albo zgodna z rzeczywistymi latarniami na balustradach; podaj źródło proporcji); murek ciągły, bez przerwy. Wyższe mury i ściany: zostaw obecne zachowanie i opisz je.
3. Wygląd: krótsza latarnia to wariant istniejącego modelu (bez pudełek zastępczych); jeśli model trzeba przyciąć albo dostać cokół, zrób to tak, żeby rysunek NPR i bryła miały ten sam kształt. Jeśli zmienia się migawka NPR, obejrzyj ją przed commitem.
4. **Skan glitchy:** nowa kontrola „latarnia w murku” (latarnia na linii niskiego murku bez korony albo murek przerwany przy latarni) z bazą w `tools/glitch-scan/test/baseline/`, która po poprawce spada (oczekiwane 0 dla niskich murków); `pnpm scan:update` w tym samym commicie.
5. `rej.py g-status G-1122 …` po naprawie (`python3 -I tools/rejestry/rej.py`) i plik w `changelog.d/` (zmiana widoczna dla gracza).

## Testy i wzorce
- Test importu albo treści, który pada bez poprawki: latarnia na linii niskiego murku stoi na jego koronie (wysokość podstawy = korona murku ± 2 cm), murek bez przerwy w jej miejscu, słup krótszy o wysokość murku. Konkretny przypadek ze schodów pod zamkiem plus wszystkie latarnie miasta na niskich murkach.
- Zrzut schodów pod zamkiem przed i po (`pnpm build`, potem zrzut z gry; ścieżki plików w raporcie); jedno e2e najwyżej, tylko jeśli zmienia się migawka.
- Jeśli rozstawienie mebli zmienia złoty hash podłogi (podłoga jest poza miastem, więc raczej nie), tylko ręcznie z nazwą reguły w commicie; dwa równe przebiegi Lublina zielone; `hashes:check`, `tables:check` po przeliczeniu (`pnpm osm:build && pnpm osm:props`, jeśli zmieniasz generator).
- Wzorzec: rozstrzyganie konfliktów obiektów przy generowaniu mapy według priorytetu i dopasowania (np. „snapping”/„attach to host” w edytorach poziomów i generatorach miast: obiekt montowany na nosiciela, jak lampy montowane na balustradzie w standardach oświetlenia ulic, PN-EN 13201 dla wysokości punktu światła); opisz, czym się różnimy.

## Bramki
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm build`; `pnpm test:related`, potem testy pakietów, które dotknąłeś; `pnpm exec vitest run tools/code-health`; skan glitchy (`pnpm scan:diff origin/main report`: tylko ubytki); `hashes:check`; skan i18n bez nowych polskich literałów. Każdy nowy test poniżej ok. 5 s.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity (najpierw test, potem poprawka); każdy kończy się liniami (także commit scalenia, jeśli scalasz main: `git merge -m "..."` z tymi liniami zamiast `pnpm merge:main`, który ich nie dodaje):
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g1122-raport.md: ustalenia (gdzie i ile), reguła i próg, wygląd, kontrola skanu z liczbą przed i po, testy z dowodem, zrzuty przed i po, wzorzec z różnicami, czego nie sprawdzono, polecenia `rej.py` (jeśli nowe wpisy), gałąź, ścieżka worktree i SHA. Zmiana dotyka mapy, więc po niej przegląd kuratora topografii.
