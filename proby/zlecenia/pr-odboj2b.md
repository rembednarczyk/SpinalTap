G-1255: twardy ogranicznik zawieszenia (`bottomOut`) przesuwał koła za odbojem jedno po drugim od lewego, więc lustrzane starty rozjeżdżały się: w niecce 0,6x7@20 do 4e-3 po 2 s, w rowie 0,6x6@15 do 0,29.

**Przyczyna (pomiar krok po kroku pary lustrzanej).** Pierwszy podkrok poza zaokrągleniami to chwila, gdy oba tylne koła są za odbojem naraz. Lewe dostawało całą swoją nakładkę, prawe resztę po jego ruchu (Gauss-Seidel w jednym przebiegu ze stałą kolejnością).

**Zmiana.** `bottomOut` rozwiązuje koła jednej osi, które są za odbojem, razem przez `solve`, czyli blokowy solver kontaktów (Catto, Box2D, LCP 2x2). Przód idzie przed tyłem, a tę kolejność lustro zachowuje. Różnice wobec Box2D: jeden przebieg na poziomie pozycji, bez iteracji. Koło przed odbojem nie wchodzi do bloku, bo przesunięcie przy jednym mocowaniu podnosi też drugie (k12 > 0 we wszystkich modelach). `contact.ts` bez zmian: zmiana `block` z rundy 1 zostawiała zaklinowane auto bez wypchnięcia (weryfikacja v1644).

**Liczby.**
- Różnica lustra poniżej 1e-9 (sonda: najwyżej 1,4e-10).
- Test G-1227 mirrored apart 5,0e-3 -> 1,7e-14.
- Sonda 1440 x 9 ziaren: przewrotki bez zmian (niecka 26, rów 134 na bok, 16 przez maskę).
- Złoty hash determinism bez zmian, bez nowego pola stanu.

**Testy.**
- `vehicle-bank.test.ts`: lustro w niecce i rowie (6 modeli, 3 pary, mediana), pada na main, przechodzi z poprawką.
- `vehicle-high-centred.test.ts`: test G-1209 r2 sprawdza też największe przesunięcie w kroku (< 0,5 m) i najmniejsze „w górę” (> 0,5) każdego ziarna. Zmiana `block` z rundy 1 daje tam czerwień (skok 17,7 m na dach).
- Warunki twarde G-1158, G-1198, G-1203, G-1204, G-1209 r2, G-1227, G-1230, G-1232, G-1235, G-1236 zielone.

**Rejestr i commity docs w tym PR.**
- G-1235: przyczyna przewrotek ustalona pomiarem. To samotny narożnik w kontakcie nadwozia, skok prędkości przechyłu 1,0-1,9 rad/s w jednym podkroku. Czeka na ADR kontaktu nadwozia; ta poprawka usuwa tylko resztkową asymetrię lustra.
- G-1238: zamknięte jako naprawione przez G-1232 (#1641), wartość 0,3994 -> 5,0e-3; wpis w archiwum.
- G-1255: nowy wpis, przyczyna, status „w PR #1644” i dopisek v1644.
- G-1256 (nowy, S3): auto wciśnięte podłogą między dwa bloki przeskakuje 2-9 m i ląduje na dachu. Już na main: `block` tuż nad progiem złego uwarunkowania daje ogromne pseudo-impulsy. Do ADR kontaktu nadwozia.

Po rundzie 2 scalony main z G-1223 (#1645) i dopisy rejestru z weryfikacji v1645: G-1223 do archiwum, nowe G-1257 i G-1258. Treść commita 3eed3601 ma jeszcze stary numer G-1253 (przed przenumerowaniem na G-1255).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
