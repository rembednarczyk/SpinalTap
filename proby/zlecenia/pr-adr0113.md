## Co
Etap 1 ADR-0113 (pozycja 2 „Następne”): nowy wybór kierunku ucieczki po mapie bezpieczeństwa, za flagą domyślnie wyłączoną, i pomiar na 59 scenach ucieczki. Domyślne zachowanie gry jest bez zmian, złoty hash też.

## Jak
- `packages/sim/src/systems/ai/flee-descent.ts`:
  - zejście po mapie pola zagrożenia (`safetyOf`) do sąsiada o największym spadku na metr, przy remisie pole bliżej kursu; ścieżka 6 m;
  - celowanie w najdalsze pole, do którego ciało dojdzie prosto, resztę omija `fleeDetourStep`;
  - przeplanowanie przy zmianie pola zagrożenia, na końcu ścieżki albo po zepchnięciu z niej;
  - poza mapą zostaje `fleeTurn`;
  - wariant B: ścieżka nie schodzi na stronę zagrożenia od prostej przez biegacza (reguła G-328 na mapie).
- Włączenie: `Simulation.create({ ..., fleeDescent: true })` albo `sim.fleeDescent = true`.
- Pomiar: `packages/sim/test/audit/` (poza `pnpm test`). Szybki test `flee-descent.test.ts` pada bez podłączenia i przechodzi z nim.

## Pomiar (pełna tabela w ADR-0113, „Pomiar etapu 1 (1.12)”)
| | wył. | A: sama mapa | B: mapa + półpłaszczyzna |
|---|---|---|---|
| skoki kierunku (suma) | 714 | 22 | 65 |
| kroki ku zagrożeniu (suma) | 828 | 1499 | 223 |
| mediana jednostek na krok | 958 | 349 | 342 |

- A wyprowadza osaczonego obok gracza (scena G-338 i wnęka: 81–84 kroki ku graczowi).
- B stoi w narożniku hali W-3, przy płocie i w martwej strefie ziarna 17.
- Przy zagrożeniu w ruchu koszt sięga 2900–4662 jednostek na krok, ponad budżet korytarza W-3 (1150).
- Istniejące asercje z flagą: A przechodzi 71 z 75 testów, B 68 z 75.

Rekomendacja: jeszcze nie przełączać. Etap 2 po decyzji użytkownika, czy osaczony przechodzień może wybiec obok gracza. Potem wariant C (gdy brak kroku po mapie, zejście wzdłuż ściany) i ponowne użycie mapy przy zagrożeniu w ruchu.

## Bramki
Typecheck, lint, depcheck i build zielone. Sim: 339 plików, 2625 testów, złoty hash bez zmian.

## Rejestr
G-1077 (S3): `safestTurn` nie działa dla strzałów, bo punkt strzału na wysokości wylotu lufy wypada poza piętro mapy.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
