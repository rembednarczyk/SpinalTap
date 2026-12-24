Zadanie: deterministyczny moduł potrąceń pieszych przez auto (polecenie użytkownika 5.12: „Dorzucisz deterministyczny moduł kolizji z przechodniami podczas prowadzenia samochodu. Potrącenie, przejechanie, potencjalna śmierć, fizyka uderzenia i odrzucenia lub wpadnięcia pod samochód”). Decyzje użytkownika: `docs/decyzje.md`, „Potrącenia pieszych z fizyką (5.12)”: (1) śmierć z krzywej ryzyka losowanej z ziarna, (2) potrącani wszyscy piesi łącznie z przechodniami tła, (3) ragdoll w rendererze idzie za torem z symulacji.

Stan dziś (main 595c4021): `packages/sim/src/world/vehicle/world-car.ts` `collideBodies` wypycha pieszego z obrysu auta; powyżej 4 m/s zdarzenie `VehicleRanOver`, napaść (`offend`), obrażenia `runOverDamage` (14 pkt za m/s ponad 4: przy 50 km/h zawsze śmierć), a żywy dostaje rzut klipem „Hit By Car” (`world/vehicle/struck.ts`: zawsze ok. 1,6 m, leży 0,8 s, wstaje); zabity pada jak po ciosie; uzbrojony wróg dostaje tylko pchnięcie; przechodnie tła (`passerby`, ADR-0040) schodzą z drogi bez skutków; leżący nie jest uderzany drugi raz; auto nie traci prędkości i nie podskakuje na ciele. Ragdoll z ADR-0075 (etapy 4–5: verlety, `DamageDealt.dir`, `settle-body`) nie jest jeszcze zbudowany.

Przeczytaj: ADR-0097 (całość, zwłaszcza „Potrąceni piesi”, kolizje nadwozia i pasek wytrzymałości), ADR-0075 (§4 ragdoll, `settle-body`, budżety), ADR-0040 (przechodnie tła), ADR-0041 (tłum), ADR-0029 i ADR-0091 (przestępstwa, świadkowie, Tessen), ADR-0065 (ciała), ADR-0116 (hovercar: zawis, ten sam kontakt z pieszym), ADR-0046, ADR-0031, ADR-0083; `packages/sim/src/world/vehicle/*` (struck, world-car, ejected-driver, foot-zones), `systems/vehicle-system.ts`, `systems/passerby-system.ts`, `systems/death-system.ts`, `world/knockback.ts`; docs/agenci-zasady.md.

Gałąź `feat/potracenia` od origin/main:
`git fetch origin main && git checkout -b feat/potracenia origin/main && pnpm install --offline`
Ciężkie komendy przez /home/user/bin/seki-heavy (maszynę dzieli agent Lublina zmieniający `packages/sim/src/content/lublin`; nie ruszaj tych plików). Jeśli main pójdzie do przodu, scal `git merge -m "..." origin/main` ze stopką, nie `pnpm merge:main`. Nie pushuj.

## Etapy (całość w ADR, w tym PR-ze etap 1)
- **Etap 1 (sim, ten PR):** ADR i deterministyczny moduł potrąceń w `sim` z kontraktem dla renderera.
- **Etap 2 (engine, osobny PR):** ragdoll na verletach z ADR-0075 §4 prowadzony torem i uderzeniami z sim, przejście do wstawania albo leżenia, budżety telefonu. Opisz w ADR, a w etapie 1 zostaw rendererowi dotychczasowy klip jako zapas (renderer dostaje nowe pola widoku, ale może je jeszcze ignorować).

## Zakres etapu 1
1. **ADR (następny wolny numer, 0118) przed kodem.** Wzorce i źródła, do których dopasujesz model, z różnicami:
   - klasy trajektorii pieszego (Ravani, Brougham, Mason 1981: wrap, forward projection, fender vault, roof vault, somersault) wybierane z prędkości auta i stosunku wysokości środka masy pieszego do krawędzi maski (bryła auta z `VehicleSpec`; autobus i hovercar mają inny przód);
   - odległość rzutu (Searle 1983/1993: lot plus poślizg z tarciem μ ok. 0,45–0,7; Wood 1988) jako test poprawności toru, nie jako jedyna formuła;
   - ryzyko śmierci z prędkości zderzenia (Tefft 2011, AAA Foundation: ok. 10% przy 37 km/h, 25% przy 51 km/h, 50% przy 68 km/h, 75% przy 80 km/h, 90% przy 93 km/h; Rosén i Sander 2009 jako drugie źródło); przejechanie kołami i uderzenie w ścianę po locie podnoszą ryzyko (podaj skąd i ile);
   - deterministyczna symulacja z ziarna (strumień `RandomPort` dla potrąceń, jak inne strumienie z seeda), stały krok, bez `Math.random` i zegara;
   - ragdoll prowadzony torem z symulacji (kinematyczny korzeń plus wolne kończyny, jak „powered ragdoll”/blend w grach akcji); różnica: symulacja rozstrzyga miejsce i skutek, renderer tylko wygląd.
2. **Uderzenie i tor (sim).** Kontakt pieszego z przodem, bokiem i tyłem auta (dziś `collideBodies`): impuls z wymiany pędu (masa auta ze spec, pieszego np. 75 kg; auto traci odpowiednią część prędkości i dostaje szkodę na pasku nadwozia, jeśli jest), klasa trajektorii, fazy: zarzucenie na maskę i uderzenie w szybę (wrap), lot balistyczny środka ciała z grawitacją, lądowanie, poślizg po jezdni z tarciem, zatrzymanie na bryłach miasta i ścianach (uderzenie w ścianę to drugi cios), ostateczne miejsce i kąt leżenia. Pieszy przy niskiej prędkości i wysokim przodzie (forward projection) ląduje przed autem i może wpaść pod nie, jeśli auto nie hamuje.
3. **Przejechanie.** Leżące ciało (potrącony, zwłoki, ogłuszony) pod kołem: auto podskakuje na nim (krótki impuls w zawieszeniu, bez wywrotki), ciało dostaje obrażenia przejechania; leżący jest uderzany ponownie tylko przez koło, nie przez bryłę nadwozia w każdym kroku (bez wielokrotnych ciosów w jednym przejeździe). Zwłoki i ogłuszeni (ADR-0065/0075) przesuwani i przejeżdżani spójnie z zapisem ciał.
4. **Śmierć i obrażenia.** Z krzywej ryzyka losowanej ze strumienia potrąceń (decyzja 1): ten sam przebieg i ziarno dają ten sam wynik; żywy dostaje obrażenia zależne od prędkości i klasy uderzenia, wstaje po locie (dłużej przy większej prędkości) i reaguje SI jak dotąd; zabity zostaje tam, gdzie wylądował (zwłoki w sim, jeśli reguły ADR-0075 tego wymagają, z uzasadnieniem w ADR). Obrażenia i śmierć idą zwykłą ścieżką (`applyDamage`, `lastHitBy`, `DamageDealt` z `dir`), więc przestępstwo i morderstwo działają jak dziś. Uzbrojony wróg też jest potrącany (dziś tylko pchnięcie): opisz, jak SI wraca do walki po wstaniu.
5. **Przechodnie tła (decyzja 2).** Przechodzień tła przy uderzeniu staje się pełną postacią (zdrowie, przestępstwo, świadkowie, zwłoki); opisz, co to znaczy dla streamingu (przechodnie znikają z chunkiem), dla zapisu (czy promowany wchodzi do zapisu; jeśli zmiana schematu, podbij `SAVE_SCHEMA_VERSION` z migracją i testem oraz zgraj się z ADR-0116, które planuje v55; zapisz wybór w ADR) i dla tłumu.
6. **Kontrakt dla renderera.** Widok (`Transform`/`CarPose` albo nowe pole) niesie fazę, tor środka ciała, chwile i punkty uderzeń (maska, szyba, ziemia, ściana) i kierunek impulsu, tak żeby etap 2 mógł prowadzić ragdoll bez zgadywania; zdarzenia (`VehicleRanOver` z klasą i prędkością, nowe dla przejechania leżącego) dla dźwięku i HUD. Zmiana portu albo zdarzenia to kontrakt: opisz w ADR. Dotychczasowy klip zostaje zapasem w rendererze.
7. **Auto.** Utrata prędkości z pędu, podskok przy przejechaniu, szkoda nadwozia; hovercar (ADR-0116) i radiowóz Tessenu potrącają tak samo przez ten sam moduł; auta ruchu ulicznego (bez fizyki) nie potrącają (zostaje jak dziś, opisz).

## Testy i wzorce
- Testy w `sim` (czyste funkcje i test sesji bez renderera, krok symulacji `freeze` + `step`, ADR-0046), które padają na main:
  - klasa trajektorii z prędkości i przodu auta (sedan, autobus, hovercar);
  - odległość rzutu w pasmie Searle'a dla μ 0,45–0,7 przy 20, 30, 50 i 70 km/h; ciało nie przechodzi przez ściany i bryły miasta, zatrzymuje się na nich;
  - ryzyko śmierci: przy 1000 ziarnach odsetek zabitych przy 37, 51, 68 i 93 km/h w paśmie krzywej (z tolerancją); to samo ziarno i przebieg dają ten sam wynik (dwa przebiegi bitowo równe);
  - przejechanie leżącego kołem: jeden cios na koło i przejazd, podskok auta, brak ciosów od bryły nadwozia w każdym kroku;
  - przechodzień tła potrącony: przestępstwo, obrażenia, zwłoki przy śmierci;
  - auto traci prędkość zgodnie z wymianą pędu; uzbrojony wróg wstaje i walczy dalej.
  Test walki albo symulacji z progiem liczy medianę co najmniej trzech ziaren.
- Złoty hash podłogi: jeśli reguły zmieniają przebieg podłogi, zaktualizuj ręcznie (`vitest -u`) i napisz w commicie, która reguła go zmieniła; dwa równe przebiegi Lublina zielone; `hashes:check`.
- Sondy mutacyjne na kluczowych regułach; czas istniejących testów sim i app w parach z main (ADR-0083).

## Bramki
`pnpm typecheck`, `pnpm lint` (kod 0), `pnpm depcheck`, `pnpm build`; `pnpm test:related`, potem testy core, sim, app, persistence (i engine, jeśli zmieniasz typ widoku); `pnpm exec vitest run tools/code-health`; skan i18n (nowe teksty dla gracza w `i18n/{en,pl}`); `hashes:check`. Każdy nowy test poniżej ok. 5 s. Zmiana widoczna dla gracza: plik w `changelog.d/`.

## Commity i raport
Conventional Commits po polsku, bez prefiksu `wip`, małe commity (najpierw test, potem zmiana); każdy, także commit scalenia, kończy się liniami:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
Bez identyfikatora modelu. Nigdy amend, force-push ani gołe `git stash`. `rm` tylko z pełnymi ścieżkami. Formatuj ręcznie jak otaczający kod (ok. 160 znaków). Limity ADR-0031 (plik 500, funkcja 120 linii; nowe w osobnych modułach, nie w `world-car.ts`).

Raport po polsku do /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/potracenia-raport.md: model (klasy, tor, poślizg, ryzyko) z liczbami (tabela: prędkość → klasa, odległość rzutu, odsetek zabitych), przechodnie tła i zapis, kontrakt dla renderera, testy z dowodem (co pada na main), złoty hash (zmieniony czy nie, którą regułą), plan etapu 2, czego nie sprawdzono, gałąź, ścieżka worktree i SHA. Jeśli całość się nie mieści, podziel (np. 1a: uderzenie, tor, ryzyko i kontrakt; 1b: przejechanie leżącego i przechodnie tła), zrób pierwszą część, plan reszty w ADR.
