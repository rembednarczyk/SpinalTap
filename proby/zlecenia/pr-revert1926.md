## Co
Cofnięcie #1926 (ADR-0134 etap 3, kierunkowskazy aut ruchu): main czerwony po scaleniu.

## Dlaczego
- `packages/sim/test/traffic-wreck.test.ts` „on a street of two lanes going its way…” przekracza limit 20 s w CI main (z pokryciem) dwa razy z rzędu (run 50602514275, próby 1 i 2; job 156159433534). Przed #1926 (344d8722, run 50598582541) ten test trwał 14,7 s (73% limitu), plik 49,9 s; po #1926 plik 60,7 s i test > 20 s.
- Lokalnie bez pokrycia czas bez zmian (5,3 s wobec 5,4 s), więc koszt to instrumentowany kod sygnału w kroku ruchu.
- Reguła: czerwony main przez scalony PR to revert; limity zostają (17.12).

## Dalej
Etap 3 wraca osobnym PR-em z tańszym liczeniem sygnału w kroku (albo z testem wraku z mniejszą liczbą kroków przy tym samym dowodzie), z pomiarem czasu pod `--coverage` przed i po.
