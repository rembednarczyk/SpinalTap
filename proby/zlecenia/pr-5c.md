## Co
ADR-0116 etap 5c: radiowóz w `respond` z syreną, 1,4 × prędkość pasa, ruch mu ustępuje.

- `sim/world/police-siren.ts`: syrena tylko w `respond`, co 2,4 s zdarzenie `PoliceSiren` dla jednostki do 150 m od graczki; rytm z `tick + id`, bez stanu w zapisie (zapis zostaje v60);
- `sim/systems/traffic-siren.ts`: pojazd z radiowozem do 40 m za sobą zjeżdża w prawo (`aside`, tylko po jezdni), pojazd na drodze przecięcia staje;
- kontrakt: nowy typ zdarzenia `PoliceSiren` w `core/src/events/domain-events.ts` (dopisek w ADR, sekcja „Wykonanie (etap 5c)”);
- app gra istniejące nagranie `alarm-siren` (bez pozycji w przestrzeni, `AudioPort` jej nie ma).

## Dowód
- `sim/test/police-siren.test.ts`: 4 z 4 padają na main, przechodzą ze zmianą; `app/test/audio-cues` pada bez linii w presenterze;
- `police-*` 76/76 (w tym bramka zapisu w trakcie dojazdu), traffic i determinism 179/179, złote hashe bez zmian;
- pomiar (Grafa, ziarna 3/5/9): dojazd 29,3/28,6/25,7 s → 24,5/22,4/25,5 s, prędkość najwyższa 12,0 → 16,3 m/s, brak uderzeń ≥ 5000 J;
- `pnpm gates` 7/7 u autora.

## Ryzyka
- radiowóz dalej traci czas na skrzyżowaniach (`FORESEE`);
- na wąskiej ulicy jedzie za pojazdem, nie wyprzedza w lewo;
- nie sprawdzono kosztu kroku (`bench:ab`) ani syreny na słuch.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
