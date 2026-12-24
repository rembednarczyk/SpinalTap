Krok 6 planu B3c6d1e (ADR-0115): zawężenie czytelników, którzy trzymali pierścień kafli. Gra równa main co do bitu.

- Sceny M0, kanału i tyłów Neon Koi: `x` i `z` rekwizytu bez terenu, wysokość przy pierwszym odczycie (`placedLater`, `lazyHeight`, `lazyPlace`). Rekwizyty gry chunka: z 228 m do 20 m od chunka.
- Paski krawężników: kolejność z pudełka i granic chunków (`stripPlace`), chunki w zasięgu z danych (`KERB_STRIP_REACH` 66 m = `kerbStripReach` 65,4 m zaokrąglone w górę). Pasy tłumu: ze 160 m do 60 m.
- Auta bez zmian: działką jest kafel (decyzja 4.12), łańcuchy już 0 m od działki.
- U1: komentarz testu rejestru. U2: `RENDER_READERS` w engine jako jedno źródło zasięgów dla testu Z12' i `ring:edge`, z testem narzędzie ≥ engine.
- `CONTENT_REACH` 78 → 71 par. Pierścień zmienia się tylko poza mapą, w trzech klasach, a każda ma punkt w teście listy zabytków. `ring:edge --reach 94` daje 0 braków, `reach:equal` daje „równe”.

Bramki: typecheck, lint, depcheck, code-health, test:related, hashes:check, determinism, tables:check, orto 0 (pomosty 19), skan 4809 → 4809 bez nowych miejsc, test:rerun sim core app persistence (5126 testów) i build: wszystkie zielone. Mutacje opisane w ADR-0115, sekcja „Wykonanie (B3c6d1e krok 6, 12.12)”.

Przegląd: topography-curator (pierścień CONTENT_REACH i sceny), change-verifier (sim).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
