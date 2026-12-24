## Zasady zachowania auta z losowym kierowcą (decyzja 13.12)

Jeden test zamiast gonienia przypadków brzegowych (`docs/decyzje.md`, „Fizyka auta: ogólne zasady”).

- `packages/sim/test/vehicle-rules.test.ts` + sceny i kierowca `packages/sim/test/car-rules-drive.ts`.
- Kierowca losowy (`SeededRandom`): gaz, hamulec/wsteczny, skręt, ręczny co 0,5–1 s. Sedan, hatchback, van, dostawczy; płasko, zbocze 18%, schodki z uskokiem, zagroda ze ścian. 2 ziarna × 20 s.
- Zasady (próg; najgorszy wynik na main): przenikanie gruntu 0,25 m (0,02) i ścian 0,75 m (0,42); stan skończony; skok prędkości 2 m/s na krok (0,63) i energii 10 J/kg (2,3); powrót na koła w 7 s (4,8); bez gazu na płaskim +0,5 m/s (0); zapis i wczytanie: ten sam `stateHash` po 15 s.
- Na main przechodzi 23/23, przełamań nie znalazł.
- Mutacje `docs/mutacje/zasady-auta.json`: 8/8 (każda psuje swoją zasadę).
- Czas: najdłuższy test 1,5 s lokalnie, plik ok. 11 s.

**Bramki u autora.** `pnpm gates --pkgs sim --skip test:rerun`: 0 z 7 padło; hashe bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
