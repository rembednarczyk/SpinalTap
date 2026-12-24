## ADR-0128 etap 1: noszenie torby i skrzyni w obrazie

- core: `ActivityId` + `carry_bag`, `carry_box` (plan zmiany kontraktu w ADR-ze przed budową; `persistence` nie zna `ActivityId`, zapis bez zmian).
- engine: klipy Farming Pack (holding idle/walk, box idle, box walk arc z `inPlace`); `carry_*` nie wygasa w marszu: nogi i biodra z chodu, ręce, klatka i głowa z klipu; rekwizyt to bryła z kitu rozpięta między nadgarstkami rigu.
- app: `__seki.activity(id, "carry_box")` (podgląd czynności NPC, test sesji).
- Nikt w grze jeszcze nie nosi (sim ustawi to w etapie 2), więc scena npr-perf bez zmian; złoty hash i `SAVE_SCHEMA_VERSION` bez zmian.

## Sprawdzone
- Test `carry-activity`: nadgarstki 0,000 m od rekwizytu, skok bioder/głowy torba 0,044 m, skrzynia 0,028 m (próg 0,1); postać bez czynności ma te same stawy. Dowód: z plikiem sprzed zmiany padają 2 z 3 (`pnpm dowod`).
- Bramki autora zielone poza flakiem `alchemia-ramp-traffic` (G-1398, naprawa w toku); weryfikator puścił też activities, model-figure-ume, routines: 49/49.
- Weryfikator: PRZYJĘTE.

## Nie sprawdzone
- Zrzut z modelami VRM (dłonie na rekwizycie), G-1399.
- Do etapu 2: daleki tłum gubi ładunek w marszu (G-1400), koszt `holdLoad` (G-1401).

## Etap 2 (dołączony, weryfikator r2 PRZYJĘTE)
- Zakupowiczki z torbą na targu (Plac Litewski): czynność nosi torbę lub skrzynkę, parasol w górze w lewej dłoni (G-1421).
- Czynność ustawiona w klatce bez czasu (dt = 0) już nie ginie (test).
- Hak testowy `__seki.simClock(true)`: postacie, tłum i auta na czasie kroków symulacji; w zwykłej grze wyłączony.
- Scena e2e `market-shopper-bag` w `e2e/npr-perf.spec.ts`: jedno wywołanie strony, gra zamrożona, ok. 30 s; migawka powtarzalna co do piksela, obejrzana.
- Złote hashe bez zmian.

## Etap 3 (dołączony, weryfikator PRZYJĘTE)
- Czynności targu `sell` i `browse` (`ActivityId`, 22 czynności) z istniejących gestów Mixamo.
- Plac Litewski od 12:00 do 18:00: tragarz sprzedaje przed ławką 2, kupujący co 40 min gry ogląda towar 1 m przed nim, potem niesie torbę do ławki 3. Te same dwie postacie, budżety telefonu bez zmian.
- Zapis bez zmiany (czynność wynika z zegara), złote hashe bez zmian.
