## Co
ADR-0111 etap 2a: przed Centrum Kultury program artystów według pory dnia, grany przez przechodniów tła placu.

## Jak
- `core`: czynności `perform_music`, `perform_circus`, `paint`, `dance`, `watch`.
- `sim/content/ck-stage.ts`: `stageShow(seed, clock)`, czysta funkcja zegara i `deriveRandom(seed, "ck-program:<dzień>")`: rano mural (+ próba tancerzy), po południu grajek / żongler / oboje, wieczorem kino albo holo-wystawa, nocą nic. `stageStop` daje pierwszym przechodniom placu role artystów, reszcie miejsca widzów (zwróconych ku scenie albo ekranowi).
- `passerbyStop` pyta najpierw o scenę; bez występu przechodnie siedzą na 4 prawdziwych ławkach placu (nowy `SpotKind` `stage` tylko dla programu, waga 0 w rutynie).
- `PASSERSBY["krakowskie-0-0"] = 3` (limit ADR-0040). Identyfikatory przechodniów są ostatnie w katalogu i niezapisywane, więc nic się nie przesuwa; złoty hash podłogi bez zmian.
- `engine`: pozy zastępcze z samego ciała; animacje i rekwizyty w etapie 3 (G-1062).
- Wzorzec: scenario points (GTA V) na smart spots (The Sims); różnica: program jest funkcją zegara, bez zapisu.

## Dowód
- `ck-stage.test.ts` (7): czysta funkcja i noc bez programu; pory dnia przez 30 dni (wszystkie warianty popołudnia i wieczoru, dzień trzyma swój występ); role; ławki na prawdziwych ławkach; trzy występy w grze (artyści przy pracy, widzowie oglądają, wszyscy na swoich miejscach).
- `routines`, czynności engine, Ume, tłum, skan glitchy (jedno nowe miejsce `figure-in-crowd` usunięte zmianą ławki), determinism, code-health: 47 plików zielone. `pnpm typecheck`, eslint zielone.

Etap 2b (datek, bilet z siadaniem gracza) i etap 3 osobno.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
