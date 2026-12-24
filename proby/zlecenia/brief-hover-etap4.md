# Brief: ADR-0116 etap 4, patrol kinematyczny radiowozów Tessenu

Repo: /home/user/SpinalTap (pracujesz w swoim worktree; gałąź `feat/hover-etap4` od origin/main). Nie pushujesz. Raport: /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/hover-etap4-raport.md, logi bramek w scratchpad/hover-etap4/.

## Najpierw przeczytaj
- CLAUDE.md (reguły twarde, złoty hash, i18n, testy ADR-0046, god objecty ADR-0031, topografia).
- `docs/adr/0116-hovercar-tessen-radiowoz.md` w całości: §4 „Ruch NPC” (patrol, ile i gdzie, kafle i pierścienie), §5 pkt 2 („Tessen wrogo” i patrol widzi gracza: heat 1 Tessen bez przestępstwa, reguła `wantedSighting` w `core/crime`; „ostrożnie” −11..−49: patrol zwalnia i jedzie za graczem ok. 10 s, bez heat), „Etapy” pkt 4, „Wykonanie” etapów 1–3 (etap 3 scalony 6.12 jako #1440: tryb jazdy `drive-mode.ts`, `POLICE_CAR_PLACE` na parkingu McDonald's, przejęcie, kara, lokalizator, zapis v55).
- ADR-0029 (heat, wsparcie, świadkowie), ADR-0091 §3a (Tessen jako policja, `reputationTier`), ADR-0050 (flota Flyweight), ADR-0114/0115 (kafle, pierścienie, `VEHICLE_ID_BASE`, sieć ruchu `traffic-net.ts` za fasadą `traffic.ts`).
- Kod ruchu: `vehiclePlan`, `TRAFFIC_ROUTES`, `RESYNC`, `SEEN_SHARE`, `aside`, `roomBeforePlayerCars`; radiowóz `police-car.ts`, `TESSEN_HOVER`.
- Rejestr: G-1141 (radiowóz nad basenem W-3 pod lustrem wody), G-1142 (ruch nie wymija auta gracza na pasie): sprawdź, czy patrol na nie trafia; jeśli tak, opisz w raporcie, napraw tylko w zakresie etapu.

## Zakres (jeden PR, sim; bez zmiany zapisu)
1. Trasy patroli: po dwie w dzielnicy z `TRAFFIC_ROUTES` (pętle albo zawroty), po jednym radiowozie na trasę; trasy przez Rynek i deptaki odpadają (Rynek bez aut).
2. Rozkład jak `vehiclePlan`: czysta funkcja ziarna i zegara, bez zapisu, o każdej porze, z prędkością pasa; id w osobnym zakresie nad `VEHICLE_ID_BASE` (bez kolizji ze slotami kafli). Poza zasięgiem fizyki radiowóz jedzie kinematycznie po rozkładzie; w zasięgu ruchu ulicznego wokół gracza tak samo jak auta ruchu (kinematycznie na pasie; fizyka zawisu dopiero przy wezwaniu w etapie 5). Patrolowy radiowóz nie jest do przejęcia (ma załogę, pyt. 5), zostaje nim tylko stały pusty z etapu 3.
3. Ruch widzi radiowóz: auta ruchu trzymają odstęp za patrolem (Gipps jak za autem ruchu), radiowóz respektuje pierwszeństwo i światła jak auto ruchu.
4. „Tessen wrogo” (≤ −50) i patrol widzi gracza (linia wzroku, 40 m, stożek strażnika): heat 1 Tessen bez przestępstwa, nowa reguła `wantedSighting` w `core/crime` (kontrakt w `core`: pakiet Architekta, uzasadnij w ADR). „Ostrożnie” (−11..−49): patrol zwalnia i jedzie za graczem ok. 10 s, bez heat, potem wraca na rozkład (`RESYNC`).
5. Renderer: patrol rysuje się jako `tessen-hover` z floty (etap 2), bez nowych wywołań rysowania; buczenie najbliższego radiowozu już jest (`HoverHum`). Sprawdź budżety, jeśli patrol wchodzi w kadr scen `npr-perf`.

Poza zakresem: wezwania, A*, kierowca AI, załoga wysiadająca, syrena, pościg, PIT, blokada (etapy 5–6).

## Wzorzec
Opisz w ADR-0116 nową sekcję „Wykonanie (etap 4)”: rozkład jako czysta funkcja czasu (deterministic schedule, jak `vehiclePlan`; wzorzec „Update Method” z pominięciem stanu, por. Nystrom), patrol jako waypoint patrol (Millington, „AI for Games”, ścieżki patrolowe), wzrok strażnika jak w ADR-0089. Napisz, czym się różnimy (bez zapisu stanu, resync poza wzrokiem) i dlaczego.

## Testy (ADR-0046, bez przeglądarki)
- sim: rozkład po wczytaniu zapisu daje te same pozycje patroli (czysta funkcja; zapis bez zmian bajt w bajt); patrol nie wjeżdża na Rynek ani deptaki; id bez kolizji z flotą i slotami kafli; ruch trzyma odstęp za patrolem; `wantedSighting`: hostile i wzrok → heat 1, cautious → podążanie ok. 10 s bez heat, neutral → nic; poza wzrokiem resync.
- Złoty hash podłogi testowej: patrol na podłodze testowej? Jeśli hash się zmieni, opisz regułę w commicie i zaktualizuj ręcznie (`vitest -u`). Dwa równe przebiegi Lublina.
- Testy z progiem: mediana trzech ziaren. Każda poprawka błędu: test pada bez niej.
- Skan glitchy bez nowych miejsc (`pnpm scan:diff origin/main report`); skan i18n baza tylko spada.

## Bramki przed oddaniem
`pnpm typecheck`, `pnpm lint`, `pnpm depcheck`, `pnpm test:related`, pełne testy dotkniętych pakietów (core, sim, app, engine), `pnpm hashes:check`, `pnpm exec vitest run tools/code-health tools/i18n-scan tools/glitch-scan`, `pnpm build`; koszt kroku miasta przed i po (`pnpm bench:ab origin/main HEAD`, pary przeplatane). Ciężkie komendy przez /home/user/bin/seki-heavy. Vitest z katalogu repo. Maszynę dzieli agent Lublina (B3b3b2c, `packages/sim/src/content/**` sceny, `traffic.ts`/`traffic-net.ts` i `parked-cars`); trasy patroli czytaj z fasady albo `traffic-net.ts` bez zmiany tych plików; czytelnik w gorącej pętli bierze zwykłą tablicę, nie `lazyArray` (lekcja z #1436). Jeśli main się zmieni: `git merge -m "…" origin/main` ze stopką.

## Commity
Conventional Commits po polsku, małe; stopka każdego commita (także merge):
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
```
Bez identyfikatora modelu. Nigdy amend, force-push, gołe `git stash`; `rm` z pełną ścieżką. Plik w `changelog.d/` (radiowozy Tessenu patrolują ulice; przy złej opinii Tessenu patrol reaguje na widok gracza).

## Raport (po polsku, wprost, bez myślników em)
Gałąź i SHA, commity, trasy patroli (dzielnica, trasa, długość, czas okrążenia), dowody testów (pada bez / przechodzi z), bramki z logami, koszt kroku, czego nie sprawdzono, ryzyka, znaleziska w formacie `rej.py g-new` (numery nadaje orkiestrator).
