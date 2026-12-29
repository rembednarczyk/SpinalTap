Testy na GitHubie z zapasem przed limitem 20 minut (G-2248)

Dla gracza nic się nie zmienia.

**Przyczyna.** Pokrycie V8 podwaja czas testu: `arm-clip` na jednej maszynie 124 s bez niego i 260 s z nim. Liczyły je też testy engine, app i tools, których kodu nie ma w raporcie.

**Zmiany**
- Pokrycie liczą tylko testy core, sim, persistence, ui i narrative. Progi są te same, a testy engine i app już ich nie podbijają.
- `arm-clip` 260 → 47 s, `arm-clip-cloth` 16 s, `arm-load` 32 s (lokalnie, po jednym przebiegu). Stary i nowy pomiar rąk i ubrań dał identyczne wyniki na 9 postaciach po 52 klatki.
- Skrzyżowania: każde ziarno jedzie raz, 3 Maja ma własny plik. Te same przypadki i progi.
- Część zaczyna od projektu z najdłuższym plikiem. Nowy test pada, gdy zapisany czas pliku przekracza 240 s; wyjątków brak.

- Składanie wyników bierze zwykłego dostawcę pokrycia, bo Vitest odtwarza tam nasz moduł pusty. Bramka czasu liczy tempo maszyny osobno dla testów z pokryciem i bez, bo szybsze testy silnika ukrywały wolną maszynę.

- Najdłuższe testy pościgu i syreny (`police-chase`, `police-unit-golden`, `police-siren`) podzielone na krótsze: te same przebiegi, sprawdzenia i ślady. Zwalniały o połowę, gdy obok ruszały testy silnika.

**Zmierzone na GitHubie** (dwa przebiegi tego PR-a): części po 6,4-12,1 i 7,2-11,4 min. Limit to 20 min, a 29.12 jedna część na main go przekroczyła. Pokrycie: 98,1% instrukcji, 93,2% gałęzi, 98,0% funkcji, 99,1% linii, wszystkie progi spełnione.

**Nie sprawdzono:** powtarzalności na większej liczbie przebiegów. Czasy sześciu zmienionych plików w `file-times.json` to szacunki; odświeżyć po kilku przebiegach main.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
