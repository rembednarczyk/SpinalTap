**Dla gracza.** Wróg walczący wręcz dużo rzadziej napiera na auto, gdy Seki stoi w szparze między autami, do której nie ma jak wejść: zwykle czeka obok. Strażnicy wsiadają do radiowozu drugą stroną, gdy inny wóz zastawi im drzwi.

**Zmiany**
- G-2365 (`round-cars.ts`): bez drogi do Seki wróg idzie do najbliższego jej miejsca, do którego dochodzi i z którego auta go nie spychają. Przy skręconych autach wylot jest mierzony tam, gdzie auta wypychają wchodzącego.
- G-2366 (`police-doors.ts`, `police-crew.ts`): przy wsiadaniu strażnik omija stronę ze stojącym wozem, także gdy ten stanie w jego ostatnich krokach. Po `CREW_WAIT` (30 s) zostaje każdy, kto nie jest w klipie wsiadania.

**Dowód** (S/obejscie)
- 192 sceny kontroli: ciosy 141 (było 141), pchanie auta ponad 200 kroków w 0 (było 10): `k-192`, przedtem `S/v-obch2-out/n-h`.
- Sześć scen G-2365: dwa ciosy, w czterech postój bez pchania: `p3`, `k-91`.
- 42 sceny z wozem 0,5-1,3 m od boku radiowozu: cała załoga wsiada w 42, najdłużej po 16,1 s: `z1`.
- Korek 4 i 6 aut: krok średnio 1,39 i 1,49 ms, baza 1,55 i 1,36 ms: `korek-*`.
- Złote ślady, zapis i schemat bez zmian.

**Nie sprawdzono.** Podglądu w grze.

**Zostaje.** Wróg albo strażnik, który już stoi w szparze do ok. 0,8 m, często z niej nie wychodzi, gdy cel jest z boku, i pcha auto. Radiowóz odjeżdża wtedy po `CREW_WAIT` bez tego strażnika, a gdy nie ma w nim nikogo, stoi pusty, aż Seki odwróci wzrok. Przy szparze 0,65-0,75 m między skręconymi autami wróg czasem czeka tam, gdzie dawniej się wcisnął (w 440 scenach kontroli 256 ciosów, na main 260; pchanie ponad 200 kroków w 10 scenach, na main w 52). Do osobnego zgłoszenia.
