## Ogłuszenie celu likwidacji i kuriera M0 zalicza neutralizację

Decyzja użytkownika 13.12.

**Zmiana:**
- **core:** flaga `down:<key>` (`downFlag`) i `M0_TARGET_KEY`. Krok M0 `eliminate_courier` kończy się po `killed:hebi_courier` albo po `down:courier`.
- **sim:**
  - `knockOut` podnosi `down:<key>` dla celu likwidacji i dla kuriera, potem sprawdza kontrakt.
  - `checkContractCleared` przy likwidacji liczy `dead:` albo `down:`. Śmierć zdejmuje `down:`, więc cel liczy się raz.
  - `body-watch`: znalazca przy celu z `down:` nie budzi go (patrzy, zgłasza napaść, szuka). Zwykli strażnicy budzą się jak dotąd.
- **Dodatki potrzebne do spójności:**
  - odłamek z haka trafia do torby ogłuszonego nosiciela;
  - grupa gangu na podwórku myjni wraca także po ogłuszeniu kuriera;
  - minimapa przestaje znaczyć ogłuszonego kuriera.
- **Bez zmian:** odznaka clean, schemat zapisu, złoty hash. Przy ochronie ogłuszony napastnik nie jest pokonany.
- ADR-0119 „Wykonanie: ogłuszenie jako neutralizacja” zawiera warunek dla E2: budzenie po uśpieniu chunka pomija cele z `down:`. Dodane wpis w `docs/decyzje.md` i changelog.

**Testy:**
- `knockout-neutralize.test.ts`: 6 testów, najdłuższy 3,4 s.
- `pnpm dowod`: testy padają bez zmiany i przechodzą z nią.
- Mutacje 10/10. Bramki zielone.

**Do decyzji Narrative:** sceny metra `metro_ride_9` i `metro_ride_25` czekają na `killed:hebi_courier`, więc po samym ogłuszeniu kuriera się nie pojawią.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
