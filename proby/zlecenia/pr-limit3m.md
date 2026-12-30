**Zmiana:** limit wierzchołków całego miasta w pamięci to 3 mln zamiast 2,5 mln (decyzja użytkownika z 30.12, ADR-0079). Test miasta liczy odtąd z najcięższego z sześciu zmierzonych miejsc, (400; −40) przy Bramie Krakowskiej, i z elewacjami 2077 na Krakowskim (2 685 754).

**Dlaczego także miejsce:** stary test stał na Placu Litewskim bez elewacji i widział 2 480 902. Z elewacjami jest tam 2 502 381, pod kliniką 2 611 304, a przy Bramie 2 689 354, więc przekroczenia nie zauważył (G-2280).

**Bez zmian:** wywołania rysowania, aktywne siatki i trójkąty scen, `phone-low`, limity frontów 2077.

**Sprawdzone:** `map-city.test.ts` 19/19, `pnpm gates`; testy, które w bramkach przekroczyły czas na przeciążonej maszynie, przeszły osobno; z progiem 2,6 mln test pada. Czas testu jak na main, tylko część z Krakowskim jest dłuższa o 1-4 s (maszyna obciążona).

**Nie sprawdzono:** pamięci na telefonie. Zmierzono sześć miejsc, nie całe miasto.


🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
