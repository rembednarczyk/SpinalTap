Naprawia: G-2197

Dwa narzędzia, które skracają pracę (decyzja 28.12). Gracz nic nie widzi.

**`pnpm mutate --auto-linie`**: mutuje logikę zmienionych linii (człony warunków, usunięte wywołania, argumenty, granice, działania), najwyżej 2 na linię i 40 w całości, najpierw podłączenia. Wynik: `plik:linia <było> → <jest> przeżywa`. Pomija to, co odrzuca kontrola typów; linie shadera tylko liczy. Działa z `--ci`, `--lista`, `--po`, `--auto-progi`.
- Próba na #2166: 40 mutacji, 13 przeżywa, z nich 1 równoważna (`tempo-proba2/mutate.txt`). Cztery z 13 są w `main.tsx`, który uruchamia tylko przeglądarka.

**Czasy testów w CI odświeżają się same**: job „What changed” (krok ok. 10 s lokalnie) daje wszystkim częściom jedną wartość: medianę 3 przebiegów main i czasy wcześniejszych przebiegów tego PR-a, także części przerwanej na limicie. Błąd kroku: wszystkie części biorą plik z repo. Podział poprawia kilka przeniesień, bo nowy układ przestawiałby większość plików.
- Symulacja, najcięższa część w min czasu plików, 3 przebiegi main: 41,3 → 36,7; 41,2 → 38,5; 32,8 → 32,8. `arm-clip` (492 s bez czasu): 36,1 bez zmian w pierwszym przebiegu, 30,9 w następnym.

**Bramka czasu porównuje ze świeżym main** (G-2197): scalenie, którego kod przeszedł pełne CI w swoim PR-ze, nie liczy testów drugi raz i nie miało czasów, więc testy z ostatnich siedmiu PR-ów uchodziły za nowe (zatrzymało to #2169 i ten PR). Teraz bramka i podział biorą czasy z przebiegu tego PR-a. Na danych czerwonego przebiegu tego PR-a: 1 przekroczenie → 0, bez zmiany progów.

**`traffic-junction-drive`** podzielony na dwa pliki (ok. 161 i 192 s), te same przypadki i limity. Drugi plik ma przepisany wyjątek bramki czasu.

Nie sprawdzono: nowe czasy dwóch plików w repo mogą raz przestawić inne pliki, więc bramka czasu może pokazać zimne starty.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
