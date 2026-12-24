G-1255: twardy ogranicznik zawieszenia (`bottomOut`) przesuwał koła za odbojem jedno po drugim od lewego, więc lustrzane starty rozjeżdżały się: w niecce 0,6x7@20 do 4e-3 po 2 s, w rowie 0,6x6@15 do 0,29.

**Przyczyna (pomiar krok po kroku pary lustrzanej).** Pierwszy podkrok poza zaokrągleniami to chwila, gdy oba tylne koła są za odbojem naraz. Lewe dostawało całą swoją nakładkę, prawe resztę po jego ruchu (Gauss-Seidel w jednym przebiegu ze stałą kolejnością).

**Zmiana.**
- `bottomOut` rozwiązuje oba koła osi razem przez `solve`, czyli blokowy solver kontaktów (Catto, Box2D, LCP 2x2). Przód idzie przed tyłem, a tę kolejność lustro zachowuje. Koło przed odbojem wchodzi do bloku ze swoim zapasem.
- `block` w `contact.ts` przy złym uwarunkowaniu nie oddaje już całości pierwszemu, czyli lewemu, punktowi:
  - dwa punkty w jednym miejscu dzielą impuls po połowie albo bierze go głębszy;
  - dwa rozpychane wzdłuż jednej linii biorą po połowie własnego (uśrednione więzy Jacobiego, Macklin i in. 2014).

**Liczby.**
- Różnica lustra poniżej 1e-9 (sonda: najwyżej 1,4e-10).
- Test G-1227 mirrored apart 5,0e-3 -> 1,7e-14.
- Sonda 1440 x 9 ziaren: przewrotki bez zmian (niecka 26, rów 134 na bok, 16 przez maskę), gorzej 0, lepiej 0.
- Złoty hash determinism bez zmian, bez nowego pola stanu.

**Testy.** W `vehicle-bank.test.ts`: lustro w niecce i rowie (6 modeli, 3 pary, mediana) oraz dwa przypadki złego uwarunkowania `solve`. Padają na main, przechodzą z poprawką. Mutacje strażnika i połówek w `block` dają czerwony test. Warunki twarde G-1158, G-1198, G-1203, G-1204, G-1209 r2, G-1227, G-1230, G-1232, G-1235, G-1236 zielone.

**Commity docs w tym PR.**
- G-1235: przyczyna przewrotek ustalona pomiarem. To samotny narożnik w kontakcie nadwozia (lustro ponad `SLOP`), skok prędkości przechyłu 1,0-1,9 rad/s w jednym podkroku. Decyzja użytkownika 12.12: miękki kontakt nadwozia w ADR-ze wspólnym z G-1254, nowy test przyjęcia (niecka 0 na bok i 0 przez maskę, rów nie więcej niż main); dopisek w tym PR; ta poprawka usuwa tylko resztkową asymetrię lustra.
- G-1238: zamknięte jako naprawione przez G-1232 (#1641), wartość 0,3994 -> 5,0e-3; wpis w archiwum.
- G-1255: nowy wpis, potem status i przyczyna (numer zmieniony z G-1253, zajętego na gałęzi G-1223).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
