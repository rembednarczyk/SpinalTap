**Co się zmienia dla gracza.** Pod `?look=full,elewacje` ulica od kliniki do Neon Koi (ADR-0143, porcja F1; obraz przyjęty 31.12):
- świeci więcej okien na 14 domach, a zgaszone szyby są szare w stalowych ramach zamiast czarnych (szyby i ramy zmieniają się w całym mieście, nie tylko na tej ulicy);
- szerokie witryny dzielą filarki z łukiem, SIEĆ ma w dzień jeden odcień;
- za drzwiami sklepów widać wnętrze, na telefonie skrzydła mają po dwie szybki i naświetle;
- trzy drzewa mają liście, które nocą łapią trochę światła.

Pod samym `?look=full` drzwi i drzewa są takie same, ale dodatkowe okna się nie palą. Bez `?look` obraz, trójkąty i wywołania są jak w main. Osobny commit zmienia w „Autorach” nazwę muralu na klinice na „Patronka od szwów” (ADR-0140).

**Koszt.** Klatka na `low` jest dłuższa o 6,3 do 12,5% niż w main, `high` w `prog` o 5,7% (maszyny GitHuba bez karty graficznej). Cel roboczy 3% jest przekroczony. Wyłączanie części po kolei nie wskazało jednej przyczyny. Liczenie operacji shadera na 14 frontach daje na `low` 2,8% więcej na parterze i 3,6% na piętrach, bez nowych próbek tekstur; najwięcej dokładają okna pięter, liczone także dla pikseli ściany poza oknem. Zmiana wchodzi mimo to, bo stoi za przełącznikiem, a zasada z 24.12 mówi, że pomiar nie wstrzymuje etapów pełnej mocy i odchudzamy z gotowego efektu; porcja trafia na listę do odchudzania po pomiarze na telefonie.

**Dowód.**
- Arkusz wzór | przyjęty | po: `S/pm/fokna/ark-koniec.png`.
- Cień L < 0,12 w `prog`: 43,8% w main, 38,9% po (limit spadku 5 punktów); na telefonie 47,3% i 42,2%, tyle co w przyjętym obrazie.
- Trójkąty telefonu na deptaku: 1 449 804, limit 1,47 mln (`S/pm/fokna/kt-po2.log`).
- Mutacje: 216 z 220 zgodnych (`S/fokna-mut3/mutate.txt`); cztery pozostałe nie zmieniają zachowania.

**Zostaje.** Korona przy Neon Koi z bliska nadal jest ciemną plamą. Kadr `prog` nie ma zapasu cienia dla następnej porcji.

**Nie sprawdzono:** prawdziwy telefon i karta graficzna.
