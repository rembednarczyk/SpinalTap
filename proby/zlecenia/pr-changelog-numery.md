## Numery w wpisach changelog.d (decyzja użytkownika 13.12)

`changelog.d/README.md` wymaga w każdym wpisie numeru glitcha albo ADR-u. Brakowało go w 217 wpisach; teraz każdy ma numer.

| Rodzaj numeru | Pliki |
|---|---|
| ADR | 133 |
| G | 37 |
| tylko PR (`#1234`, brak glitcha i ADR-u w źródłach) | 47 |
| bez numeru | 0 |

- Źródła: commit dodający plik (`git log --diff-filter=A`), statusy glitchy z numerem PR, wiersze T- w topografii, sekcje ADR-ów.
- Numer w nawiasie przed kropką na końcu wpisu, reszta treści bez zmian. `README.md` i `CHANGELOG.md` nietknięte.

### Sprawdzone
- grep (G-/ADR-/#) przed: 217 wpisów bez numeru, po: 0.

### Niesprawdzone
- Opisy PR-ów na GitHubie. Kilka numerów przypisanych z oceny treści, nie z tematu commitu (lista w raporcie agenta).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
