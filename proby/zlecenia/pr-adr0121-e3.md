ADR-0121, etap E3: pilot System map dla kontaktu nadwozia z gruntem.

- 9 kart w `docs/mapa/auta/`: 8 obiektów i proces `driveCar`, 119 cytatów `plik:linia symbol`.
- `pnpm mapa:index` generuje `_index.md`.
- Test cytatów: pada, gdy symbol zniknie z cytowanej linii albo indeks odbiega od generatora. `tools/mapa` jest w CROSS_CUTTING `ci-scope`, więc test uruchamia się przy zmianach w sim.
- Dodatkowo wpisy w `docs/decyzje.md`: próg 500 tokenów w sondzie i krótkie raporty dla użytkownika.

Wzorzec: ICM System map (karty z cytatami i sekcją Hits / Does not hit).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
