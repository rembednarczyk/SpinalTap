Testy na GitHubie z zapasem przed limitem 20 minut (G-2248)

Dla gracza nic się nie zmienia.

**Przyczyna.** Pokrycie V8 podwaja czas testu: `arm-clip` na jednej maszynie 124 s bez niego i 260 s z nim. Liczyły je też testy engine, app i tools, których kodu nie ma w raporcie.

**Zmiany**
- Pokrycie liczą tylko testy core, sim, persistence, ui i narrative. **Do decyzji:** progi są te same, ale testy engine i app już ich nie podbijają. Sam szybki podzbiór (451 plików) daje w sim 90,2/79,8/90,7/92,4% przy progach 85/75/85/85, a `items` ma 100% razem z testami ui.
- `arm-clip` 260 → 47 s, `arm-clip-cloth` 16 s, `arm-load` 32 s (lokalnie, po jednym przebiegu). Stary i nowy pomiar rąk i ubrań dał identyczne wyniki na 9 postaciach po 52 klatki.
- Skrzyżowania: każde ziarno jedzie raz, 3 Maja ma własny plik. Te same przypadki i progi.
- Część zaczyna od projektu z najdłuższym plikiem. Nowy test pada, gdy zapisany czas pliku przekracza 240 s; wyjątków brak.

**Prognoza ośmiu części** (czasy z 5 przebiegów main, z przygotowaniem): zwykła maszyna 11,7 → 8,0-9,5 min, wolna (× 1,6) 18,2 → 12,3-14,7 min.

**Nie sprawdzono:** czasów na GitHubie po zmianie. Prognoza zakłada, że bez pokrycia test trwa 0,5-0,65 dotychczasowego czasu. Czasy sześciu zmienionych plików w `file-times.json` to szacunki; odświeżyć po kilku przebiegach main.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
