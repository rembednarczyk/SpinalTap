import sys; sys.path.insert(0,sys.path[0] or "."); from ed import *
# 0145
f=F("docs/adr/0145*.md")
f.r("u Seki włączony na stałe, reszta obsady w następnej porcji","u Seki włączony na stałe (#2211), reszta obsady w budowie, zob. „Etapy”")
f.r("| reszta ruchów Seki bit w bit; u reszty obsady pełny ruch się nie włącza |","| reszta ruchów Seki bit w bit; u reszty obsady pełny ruch się nie włącza (ten warunek wygasa z etapem 2) |")
f.r("| Kaito i Mei w chodzie, biegu, ciosie i powaleniu do 2 mm od stanu sprzed zmiany |","| Kaito i Mei w chodzie, biegu, ciosie i powaleniu do 2 mm od stanu sprzed zmiany (wygasa z etapem 2, test do przepisania) |")
f.r("\n## Konsekwencje\n","""
## Etapy
| Etap | Zakres jednego PR-a | Zależy od |
|---|---|---|
| 1 (zrobione 29.12, #2211) | Seki | nic |
| 2 | reszta obsady, film dla użytkownika przed scaleniem (decyzja 29.12); znika `?ruch=dawny`, testy `full-motion` i `motion-others` przepisane | 1 |
| 3 | sprawdzenie, czy reguła dłoni nad ziemią (#2190, #2196) jest jeszcze potrzebna (decyzja 29.12), i zdjęcie pięciu wyjątków dłoni Moriego (G-2254); jeśli przyczyna zostanie, prosty łokieć w pliku generatora | 2 |
| 4 | powrót do poprawek pojedynczych ruchów, które czekały na wynik: G-2054, G-2055, G-2174, G-2179 | 2 |

ADR-0075 etap 3 (krótsze zabicie w chwycie) rusza te same dłonie, więc idzie po etapie 2.

## Konsekwencje
""")
f.w()
# 0138
f=F("docs/adr/0138*.md")
f.r("Wyróżnik 2, drugi w kolejce, po ADR-0137.","Wyróżnik 2. ADR-0137 E1 jest w main (#2058), więc E1 można zaczynać.")
f.r("Czasu na telefonie nikt nie zmierzył. Przy celu 30 kl./s klatka trwa 33 ms, więc spodziewamy się jednego przycięcia do ok. 66 ms na kadr (rachunek). Rozstrzyga pomiar w E1.",
"Zwykła klatka na telefonie użytkownika trwa 31,1 ms, a z nowym wyglądem (`?look=full`) 46,4 ms (ADR-0079, pomiary 23.12 i 29.12). Kosztu samego dodatkowego kadru nikt nie zmierzył. Rachunek: przycięcie do ok. 62 ms dziś i ok. 93 ms z nowym wyglądem, czyli ponad próg 40 ms. Dlatego E1 od razu porównuje pełny kadr z drogą zapasową (mała tekstura bez kreski).")
f.r("w tym samym obrocie pętli **przed** zwykłym `scene.render()` (`app/src/main.tsx:274-276`).","w tym samym obrocie pętli **przed** zwykłym `drawPicture` (`app/src/game-frame.ts`). Kadr świadka nie idzie przez `drawPicture`, bo ta funkcja zgłasza też gotowy obraz dla autozapisu (G-2190).")
f.r("pomiar kosztu i zrzuty | M | brak |","pomiar kosztu pełnego kadru i drogi zapasowej, zrzuty | M | brak |")
f.r("| M | E1, H1 (wspólne sprzątanie po starej grze) |","| M | E1 |")
f.r("`phone-hud.ts`, `phone.ts`, `main.tsx` (jedno wywołanie)","`phone-hud.ts`, `phone.ts`, `game-frame.ts` (jedno wywołanie)")
f.r("| E2 i pomiar na telefonie |","| E2 i pomiar dodatkowego kadru na telefonie użytkownika (ADR-0079) |")
f.r("To droga zapasowa, jeśli pomiar przekroczy próg.","To droga zapasowa; E1 mierzy obie, a wygrywa ta, która mieści się w progu.")
f.r("- Czas dodatkowej klatki na telefonie: pomiar E1 na maszynie agenta, potem 15 minut z telefonem użytkownika (ADR-0079).","- Czas dodatkowego kadru na telefonie: pomiar E1 na maszynie agenta, potem razem z najbliższym pomiarem pełnej mocy na telefonie użytkownika (ADR-0079).")
f.w()
# 0075
f=F("docs/adr/0075*.md")
f.r("Został jeden mały PR: krótsze zabicie w chwycie („Dane do budowy (22.12)”), po nim ADR idzie do archiwum.","Został jeden mały PR: krótsze zabicie w chwycie („Dane do budowy (22.12)”), po porcji obsady z ADR-0145; po nim ADR idzie do archiwum.")
f.r("| ADR-0125 4b2a scalone; nie równolegle z P2 planu H1 (`choke-arms.ts`) |","| ADR-0145 etap 2 (rusza te same dłonie); nie równolegle z P2 planu H1 (`choke-arms.ts`) |")
f.r("| archiwum | ADR do `docs/adr/archiwum`, G-481 zostaje w rejestrze jako osobna sprawa |","| archiwum | ADR do `docs/adr/archiwum` |")
f.r("- **Obraz:** zrzuty zabicia w FPP i TPP w 0,27 i 0,8 s.","- **Dłonie** (`dead-hands.test.ts`, #2196): po skróceniu klipu dłonie zabitego w chwycie dalej leżą na ziemi, jeśli reguła zostanie po ADR-0145 etap 3.\n- **Obraz:** zrzuty zabicia w FPP i TPP w 0,27 i 0,8 s.")
f.r("Jeśli się ruszy, praca staje i wraca do użytkownika.","Jeśli się ruszy, autor wyjaśnia przyczynę; hash wolno zmienić ręcznie, gdy wynika z przyjętego zabicia 0,8 s, po PRZYJĘTE weryfikatora i z opisem w commicie (użytkownik, 23.12).")
f.line("- G-481 (śmierć w skoku",None)
f.w()
# 0086
f=F("docs/adr/0086*.md")
f.r("reszta w sekcji „Dane do budowy (22.12)”.","zostały U3–U5 („Dane do budowy (22.12)”); hełm, kamizelkę z płytami i drugi krój kurtki (dawne U1, U2, U6) robi ADR-0132 E10 i E11.")
f.r("**22.12:** U1, U2 i U6 przejmuje generator z ADR-0132 (etapy E10 i E11), warunki przyjęcia zostają te same. Tu zostają U3–U5.","**22.12:** U1, U2 i U6 przejął generator z ADR-0132 (etapy E10 i E11) razem z warunkami przyjęcia. Tu zostają U3–U5.")
f.line("| U1 |",None); f.line("| U2 |",None); f.line("| U6 |",None)
f.r("Po U6 lista się kończy. Dalsze ubrania powstają tylko razem z nowymi przedmiotami.","Do sprawdzenia przy budowie: U4 po wejściu nowej Seki (ADR-0132 E8s), bo lamówka na dzisiejszej kurtce mogłaby powstać dwa razy.\n\nPo U5 lista się kończy. Dalsze ubrania powstają tylko razem z nowymi przedmiotami, w ADR-0132.")
f.line("| hełm / kamizelka |",None); f.line("| odstęp kamizelki od ciała |",None); f.line("| koszt rysowania | hełm",None); f.line("| tekstura | 512",None)
f.line("- **U1:**",None); f.line("- **U2:**",None); f.line("- **U6:**",None); f.line("- Skrypty Blendera: dwa przebiegi",None)
f.line("- Celowanie z oczu (FPP): hełm",None)
f.cut("### Czego nie wiadomo\n","## Źródła NC i NC-SA (15.11)","")
f.w()
