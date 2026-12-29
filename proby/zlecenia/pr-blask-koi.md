fix(engine): blask karpia Neon Koi i lista warstwy blasku (G-2244, G-2245, G-2246)

**Dla gracza (tylko `?look=full`)**
- Różowe światło karpia nie prześwituje przez sufit baru. Z ulicy świeci jak dotąd.
- Po przycięciu gry albo powrocie z daleka na łuskach nie zostaje jasna plama po fali.

**Co się zmieniło**
- G-2244: `updateGlow()` ocenia karpia osobno od szyldu, w siedmiu punktach obrysu rurek. Świeci, dopóki widać choć jeden.
- G-2245: `wave()` zdejmuje blask z łusek także po skoku zegara prosto w lot.
- G-2246: `PropViews.despawn` wypisuje siatki z warstwy blasku (szyldy, lampy, torby, karp).
- Test „goes through no house” mierzy odstęp od prawdziwych brył: najmniej 1,06 m. Przelot bez zmian.

**Dowód**
- `pnpm dowod`: testy padają bez zmiany, przechodzą z nią (`S/blask-dowod`).
- Mutacje z `--auto-progi --auto-linie`: 44/44 zgodne (`S/blask-mut2/mutate.txt`).
- `pnpm gates`: 7 z 7 zielone, złote hashe bez zmian (`S/blask-gates2`; po dopisaniu testów cztery bramki jeszcze raz, `S/blask-gates3`).
- Zdjęcia przed i po (`S/blask-zdj2/arkusz.png`): w barze znika sam obrys karpia; z deptaka karp jest taki sam.

**Nie sprawdzono**
- Prawdziwy telefon. Pełne testy pakietów i e2e idą w CI na wersji ze scalonym #2198 (wynik w zakładce Checks).
- Skok zegara tylko w teście jednostkowym, bez filmu.

Naprawia: G-2244, G-2245, G-2246

S = /tmp/claude-0/s/999399459739/scratchpad

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
