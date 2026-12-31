**Co się zmienia dla gracza.** Pod `?look=full,elewacje` ulica od kliniki do Neon Koi jest nocą żywsza (ADR-0143, porcja F1; obraz przyjęty 31.12, uwagi oceny wprowadzone).
- Okna: więcej zapalonych mieszkań na 14 domach. Zgaszone szyby są szare, w stalowych ramach, zamiast czarnych dziur.
- Witryny: szerokie szyby kliniki, SIECI i OBRĄCZEK dzielą filarki z łukiem, różowe wnętrza są spokojniejsze, SIEĆ ma w dzień jeden odcień.
- Drzwi pięciu sklepów pokazują wnętrze. Na telefonie mają stalowe skrzydła z dwiema szybkami każde, szczelinę na całą wysokość i oszklone naświetle.
- Trzy drzewa mają liście zamiast gładkich kul. Nocą liście łapią trochę światła ulicy.

**Pod samym `?look=full`** drzwi i drzewa są takie same, ale dodatkowe okna się nie palą: działają tylko z `elewacje`.

**Dowód.** Arkusz wzór | przyjęty | po: `S/pm/fokna/ark-koniec.png`, zdjęcia `S/fokna-zdjk`.
- Cień (L < 0,12) w `prog` na komputerze: 43,8% w main, 38,9% po zmianie (limit spadku 5 punktów). Na telefonie 47,3% i 42,2%, tyle samo co w przyjętym obrazie.
- Trójkąty telefonu na deptaku: @TRI@ przy limicie 1,47 mln (`S/pm/fokna/kt-po2.log`).
- Koszt klatki: @KOSZT@
- Mutacje: @MUT@

**Zostaje.** Korona przy Neon Koi z bliska to nadal ciemna plama, choć jaśniejsza niż przedtem. Następna porcja (mokry bruk) nie ma zapasu cienia w `prog`.

**Nie sprawdzono:** prawdziwy telefon i karta graficzna.
