## Co się zmienia dla gracza
- Auta objeżdżają Seki stojącą na pasie tylko po jezdni i tylko wtedy, gdy nikt nie nadjeżdża. Gdy objazd się nie mieści, czekają.
- Trolejbusy trzymają dłuższy odstęp, a auta dostawcze jeżdżą po ulicach pieszych najwyżej 20 km/h.
- Auto nie pojawia się już tak blisko stojącego, że w nie wjeżdża.
- Auto spłoszone strzałem hamuje przed zawrotką zależnie od prędkości i zawraca z prędkością do ok. 4 m/s (wcześniej do 9 m/s, a na jednym ziarnie 17 m/s).

## Jak
- Profile kierowców jako dane (`world/driver-profile.ts`). Agresywni kierowcy są opisani, ale ich udział to 0; włącza ich etap P2b3.
- Droga hamowania przed zawrotką: `turnBrakeWay` w `traffic-headway.ts`. Opis wartości w ADR-0133.
- Złote hashe i schemat zapisu bez zmian.

## Sprawdzone
- Niezależna weryfikacja w czterech rundach, ostatnia PRZYJĘTE: 95 przejazdów przez zawrotki na pięciu dodatkowych ziarnach, a zwykły ruch identyczny przed i po w 8 scenach.
- Wydajność: 10 par pomiarów w rundzie 3, średnio −2,1%.
- Próbne scalenie z main 89ce3401: typecheck `sim`, testy ruchu i determinizmu 291/291.
- Bramki autora 7/7. Po nich zmieniły się tylko opis mutacji i komentarz w teście.

## Niesprawdzone
- Gra w przeglądarce i e2e (idą w CI).

**Narzędzie doboru testów:** po tej zmianie `traffic-aside.ts` jest pomocnikiem pomocnika, więc `test:related` przestał uruchamiać dla niego testy zdarzeń ruchu. Narzędzie idzie teraz w górę do pierwszego pliku, który wysyła zdarzenia (nowy przypadek w `select.test.ts` pada bez poprawki).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
