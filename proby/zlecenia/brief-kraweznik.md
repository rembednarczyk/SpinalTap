# G-2185, G-2186, G-2188, G-2187: radiowóz przy krawężniku i na ciasnych skrętach
Zasady: S/brief-rules.md, umiejętność glitch-triage. S=/tmp/claude-0/s/999399459739/scratchpad. Worktree /home/user/SpinalTap/.claude/worktrees/kraweznik, gałąź fix/radiowoz-kraweznik z origin/main (co najmniej 283d15506, #2165). Wpisy: `cd /home/user/SpinalTap/.claude/worktrees/rejestr-1374 && python3 -I tools/rejestry/rej.py show G-2185` (tylko odczyt). Sondy z poprzedniej paczki do wzięcia za wzór: S/v2-pas-* i S/v-pas*. Praca LEKKA.

## Osobny commit i test na wpis; najpierw odtwórz na bazie
1. **G-2185 (S3, najważniejsze)** `pullOver` w `packages/sim/src/world/police-kerb.ts` zsuwa ostatnie 14 m do krawężnika i nie widzi drzew ani słupków: Szkolna, trasa 74, S 138-147 (do 33 kJ), Niecała, trasa 29, S 112-116. Zjazd ma omijać wszystkie bryły tą samą miarą co oś pasa z #2165 (`packages/sim/src/content/lane-room.ts`), bez drugiej kopii reguły: zsuwa się tylko tyle, ile jest miejsca, albo staje wcześniej lub dalej. Załoga dalej ma gdzie wysiąść.
2. **G-2186** Cicha, trasa 27, S 185-192, dwie bryły: ustal, czy to też `pullOver`.
3. **G-2188** na łącznikach 51 na 104, 81 na 84 i 74 na 82 wóz schodzi z osi o 0,9-1,0 m i ociera się o latarnię. Dokładniejsza jazda po łuku (wolniej albo lepszy punkt celowania), bez zmiany innych łączników. Jeśli wymaga strojenia całego kierowcy, opisz pomiar i zostaw.
4. **G-2187** zwykły ruch zahacza bryły na Dolnej Panny Marii (0,08-0,15 m) i na Cichej (0,43-0,51 m). Cicha wynika z za szerokiej jezdni (G-2184, praca z kuratorem): tu tylko to, co da się bez zmiany mapy.

## Warunki
Mapy i danych nie zmieniasz. Zachowanie policji bez zmian poza torem jazdy: czas przyjazdu na 12 zwykłych wezwaniach nie rośnie o więcej niż 5 %. Złote ślady `police-unit-golden.test.ts` i `traffic-golden.test.ts` zmieniasz ręcznie tylko przez te poprawki, z powodem w commicie. Zdarzenia nazwanego w ponad 20 plikach testów nie dopisuj (`hitsOf(sim)`). Każdy test do 50 % limitu.

## Dowód
Test każdego wpisu pada bez poprawki; ziarna 941, 957, 911-913, 921 i co najmniej 6 nowych; energia uderzeń przed i po w tabeli. Mutacje docs/mutacje/radiowoz-kraweznik.json, `--ci` (S/mutacje-ci.md). Bramki raz: `VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2 /home/user/bin/seki-heavy timeout 3500 pnpm gates`. Nie kończ, dopóki każda bramka nie da wyniku. Opis PR S/pr-kraweznik.md: pierwszy wiersz „Naprawia: G-…” tylko domknięte, zakończenie (stopka) jak w S/pr-petla.md; plik w changelog.d nie obiecuje więcej, niż zmierzono (poprzednia paczka wróciła przez to dwa razy).

## Kolizje
`petla` (#2166) zmienia `push-player.ts`; inne gałęzie nie ruszają `packages/sim`. Rejestru nie edytujesz; znaleziska poboczne w raporcie.
