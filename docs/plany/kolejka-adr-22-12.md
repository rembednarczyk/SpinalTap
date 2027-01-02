# Kolejka etapów z otwartych ADR-ów (22.12, stan 31.12)

Jedna lista etapów, które zostały w `docs/adr` (wiersz znika po scaleniu, numery zostają; nowe wiersze od 31.12 mają numery od 203). Kroki 1–9 to kolejność z sekcji 6 przeglądu (`docs/plany/przeglad-adr-22-12.md`), przyjęta przez użytkownika 22.12 (`docs/decyzje.md`, „Przegląd otwartych ADR-ów: osiem odpowiedzi”). Wyróżniki są pogrubione. Zakres, liczby i test przyjęcia każdego etapu są w jego ADR-ze; gdy ta tabela mówi co innego niż ADR, obowiązuje ADR. Po scaleniu etapu wykreśl jego wiersz tutaj, a w ADR-ze oznacz go „(zrobione DD.MM, #N)”.

## Jak czytać
- **Grupa „ciężkie”** idzie przed krokami 1–9: pełny ruch obsady (29.12), nowa Seki i „Pełna moc”. Kolejność „Pełnej mocy” (`docs/decyzje.md`, 24.12 i „Plan po pomiarze pełnej mocy na telefonie”, 29.12): ocena fragmentu, pomiar części, co ujmujemy, włączenie, Brama Krakowska, reszta miasta. Z „Kolejności ciężkich prac” (27.12) wszystko jest w main. 0142 idzie zaraz po oknach wzorcowej ulicy (użytkownik, 31.12).
- **Generator postaci (0132) ma jedno stałe miejsce**, aż Mori i Seki będą w grze (zgody z 23.12, pkt 10). Mori jest w grze od 29.12 (#2195), Seki od 1.01 (#2254). Reszta kolejki korzysta z dwóch pozostałych miejsc.
- **Dwa miejsca na ADR-y naraz, w rozłącznych obszarach:** jedno bierze najwyższy wolny wiersz „sim”, drugie najwyższy wolny „engine/ui/tools”. Wiersz z dwoma obszarami zajmuje oba. Trzecie miejsce jest na glitche.
- **Wolny** znaczy: wszystko z kolumny „Zależy od” jest w main. Zablokowany wiersz się omija, a nie czeka na niego.
- **Krok „luźne”** nie ma miejsca w sekcji 6. Takie etapy wypełniają obszar, w którym nic innego nie jest wolne. Kolejność między ADR-ami w tej grupie jest umowna.
- **„Po umówionych”** to cztery pomysły i kapsuła przyjęte 23.12 (pkt 8 i 9), za rzeczami umówionymi.
- Rozmiary: S mały, M średni, L duży PR; ocena z kodu, nie w dniach.

## Zasady wspólne
- **Wersja zapisu.** Na main jest 70 (31.12). Bierze następną wolną ten PR, który wejdzie pierwszy, a reszta przesuwa numer przy aktualizacji gałęzi. Czekają: 0106 E3, 0089 8b, 0111 3f, 0135 etap 2 oraz G-1500 i G-1366 pkt 2, które można dołączyć do najbliższego podbicia.
- **Złoty hash:** zgoda ogólna z 23.12 na przyjęte zmiany i naprawy z rejestru (`docs/decyzje.md`, „Zgody na zmiany zachowania gry”, pkt 1). Nowe pomysły na rozgrywkę wracają do użytkownika.
- **Duże klasy:** H2, H11, H12 i H15 z 0031 nie mają wiersza, bo dzielimy je, gdy blokują zaplanowaną pracę (zgoda 23.12). H11 idzie przed modelami z generatora.
- **Dług po H4 (#2038):** to samo zerowanie „nowej drogi” jednostki jest napisane trzy razy (`police-stages.ts`, `police-pursuit.ts`, `police-block.ts`), a siatka testów nie widzi ustawienia blokady z drugiej strony (`lineUp(..., false)`).
- **Do sprawdzenia przed 0143 P2 (uwagi z P1, 23.12):** migotanie w ruchu, udział cieni i przerywana kreska na ramie drzwi Ramen.
- **Glitche obok:** G-079 odblokowuje 0062 D1 (razem z G-633) i 0111 3e.
- **Poza kolejką:** głosy (0060 G) czekają na decyzję użytkownika, rozrost mapy (0114) na warunki wznowienia z ADR-u, a lżejsze tekstury (0076) na ocenę użytkownika na telefonie.

## Kolejność
| Lp. | Krok | Etap | Zakres | Rozmiar | Zależy od | Obszar |
|---|---|---|---|---|---|---|
| 203 | lekkie | 0145 2b | etap 2 zrobiony 31.12 (#2232); zostaje usunięcie `?ruch=dawny` po pomiarze kosztu na telefonie | S | pomiar na telefonie | engine |
| 204 | ciężkie | 0145 3 | czy reguła dłoni nad ziemią (#2190, #2196) jest jeszcze potrzebna; pięć wyjątków Moriego (G-2254) | bez wyceny | nic (0145 2 w main) | engine/ui/tools |
| 205 | ciężkie | 0145 4 | odłożone poprawki ruchów: G-2054, G-2055, G-2174, G-2179 | bez wyceny | nic (0145 2 w main) | engine/ui/tools |
| 253 | zrobione | 0143 F1 | wzorcowa ulica, porcja 1: okna, witryny, drzwi i trzy drzewa (#2236, 31.12) | M | nic | engine/ui/tools |
| 253a | zrobione | 0143 P3g-2 | drzewa: wiatr, płynne przejścia, korony z daleka (#2242, #2243, 31.12) | M | nic | engine |
| 254 | zrobione | 0143 F2 | wzorcowa ulica, porcja 2: mokry bruk i mgła, odbicia akwarium (#2256, 1.01) | M | F1 | engine/ui/tools |
| 255 | zrobione 31.12 (#2234) | 0143 F3 | wzorcowa ulica, porcja 3: pionowe szyldy, NEON KOI, drobne przedmioty | M | nic | engine/ui/tools |
| 256 | ciężkie | 0143 F4 | wzorcowa ulica, porcja 4: tusz, fioletowe ściany i czerń | M | F1, F2 | engine/ui/tools |
| 257 | ciężkie | 0143 ocena 2 | druga ocena fragmentu, próg 8/10 w cechach 1–6 | S, bez kodu | F1–F4 | engine/ui/tools |
| 258a | lekkie | 0143 P3i | zrobione 1.01, #2246 (357 malunków): graffiti od nowa: wzornik, farba w silniku, rozmieszczenie bez domów z rejestru | L | nic, kafle mapy po schodach (#2231) | engine/osm-import/tools |
| 208 | ciężkie | 0079 E3g | pomiar z telefonem: części pełnej mocy (`?koszt=moc`), dodatkowy kadr, czas startu, wnętrze Neon Koi | S | użytkownik z telefonem | pomiar |
| 209 | ciężkie | 0079 E3h | co ujmujemy z pełnej mocy, żeby klatka zeszła do 33 ms (mniej pikseli: przełącznik #2273, czeka na pomiar użytkownika) | M | E3g | engine/ui/tools |
| 210 | ciężkie | 0143 P2 | włączenie nowego wyglądu dla gracza, nowe migawki NPR | M | ocena 2 (8/10), 0079 E3h (33 ms); decyzje użytkownika z listy niżej | engine/ui/tools |
| 211 | ciężkie | 0143 P3c-brama | Brama Krakowska: bryła i oś (G-2084), dziedziniec, ganki, pająk, rysa i mur ze światła | L | ocena 2 | engine/ui/tools |
| 212 | ciężkie | 0143 P3b | reszta wschodniego Krakowskiego i nadbudowy w reszcie miasta | M | ocena 2 | engine/ui/tools |
| 213 | ciężkie | 0143 P3c | Stare Miasto i warstwa 2077 na zabytkach | M | P3b, P3c-brama | engine/ui/tools |
| 214 | ciężkie | 0143 P3d | targ i Podzamcze | M | P3b | engine/ui/tools |
| 215 | ciężkie | 0143 P3e | zachodnie Krakowskie, Plac Litewski, Niecała, Chopina | M | P3b | engine/ui/tools |
| 216 | ciężkie | 0143 P3f | Czechówka, Podwale, doki | S | P3d | engine/ui/tools |
| 217 | ciężkie | 0143 P3g | drzewa i mała architektura | M | ocena 2 | engine/ui/tools |
| 218 | ciężkie | 0143 P3h | widok z góry: dachy Starego Miasta i bliskie wieżowce | L | P3c | engine/ui/tools |
| 219 | ciężkie | 0143 P3-grunt | lżejsza siatka gruntu bez zmiany obrazu; nie blokuje innych etapów miasta | M | nic | engine/ui/tools |
| 220 | ciężkie | 0143 P3a-4 | sterczyny, arkady i prześwit koronki kliniki, „później” (użytkownik 30.12) | do wyceny | nic | engine/ui/tools |
| 221 | zrobione | 0142 C0 | miejsce w `toon-shader.ts`, obraz bez zmian | S | #2237, 31.12 | engine/ui/tools |
| 222 | zrobione | 0142 C1 | nowe cieniowanie postaci za `?shading=sheet` (#2266, 01.01) | M | C0 | engine/ui/tools |
| 223 | zrobione | 0142 C2 | strojenie: tłum, barwione ubrania, rekwizyty, neony na postaciach (#2266, 01.01) | M | C1 | engine/ui/tools |
| 224 | zrobione | 0142 C3 | film, pomiary i niezależna ocena (#2266, 01.01) | S | C2 | engine/ui/tools |
| 225 | zrobione | 0142 C4 | włączenie dla gracza, stary wygląd pod `?shading=dawne` (#2271, 02.01) | M | C3 co najmniej 7/10 w każdym punkcie | engine/ui/tools |
| 7 | 2 | 0075 3 | zabicie w chwycie 0,8 s, potem ADR do archiwum | M | 0145 etap 2 (te same dłonie); nie razem z H1 P2 | sim i engine |
| 11 | 3 | 0031 H1 K4 | silnik: tabela `AFTER_CLEAR` | M | nic; następny krok H1 | engine/ui/tools |
| 15 | 3 | 0031 H1 P2 | `CameraRig.clear()` | M | H1 K4 | engine/ui/tools |
| 16 | 3 | 0031 H1 K3 | test całości po wczytaniu | M | H1 K4 i P2, na końcu H1 | engine/ui/tools |
| 22 | 4 | 0106 E5a | GPS: wyjście z budynku na tej samej kondygnacji | M | nic | engine/ui/tools |
| 23 | 4 | 0106 E5b | GPS: piętra i podziemia | M | E5a | engine/ui/tools |
| 24 | 4 | 0106 E5c | GPS: węzły dla miejsc bez grafu | M | E5a | sim |
| 25 | 4 | 0106 E3 | znacznik w zapisie | S | nic; nowa wersja zapisu | engine/ui/tools i `core` |
| 26 | 4 | 0107 E4a | wykrycie urządzenia | S | nic | engine/ui/tools |
| 27 | 4 | 0107 E4b | znaki przycisków w HUD | M | E4a | engine/ui/tools |
| 28 | 4 | 0107 E4c | ekran sterowania z kolumną pada | S | E4b | engine/ui/tools |
| 30 | 4 | 0107 E4e | mapa miasta z gałki (G-1954) | S | E4a | engine/ui/tools |
| 31 | 4 | 0107 E4f | quickhacki i kierunkowskazy z pada (krzyżak, użytkownik 23.12) | M | E4b | engine/ui/tools |
| 34 | 4 | 0079 E3c | korekta progów z raportu | S | E3g | engine/ui/tools |
| 35 | 4 | 0079 E3d | limit klatek 30, opcja 60 | S | E3h: klatka do 33 ms, także z nowym wyglądem | engine/ui/tools |
| 36 | 4 | 0079 E3e | automatyczna jakość; zmiana ostrości pokazana na zdjęciach | M | E3c, E3d | engine/ui/tools |
| 37 | 4 | 0079 E3f | pierwsze wydanie z podpisanym APK | S | klucz podpisu od użytkownika | engine/ui/tools |
| 38 | 4 | 0057 E2a | ekran ładowania przed budową symulacji | M | nic | engine/ui/tools |
| 39 | 4 | 0057 E2b | shadery podglądu postaci przy ładowaniu | S | nic | engine/ui/tools |
| 40 | 4 | 0057 E2c | raport czasu startu w CI | S | E2a | engine/ui/tools |
| 226 | 5 | 0116 G-1894 | zegar szukania i posiłków w czasie świata; przed 0139 E1 | S | nic, może iść od razu | sim |
| 41 | 5 | 0116 6m | wzrok nad dachem auta (G-1390) | S | nic, może iść od razu | sim |
| 42 | 5 | 0116 6n | śliska jezdnia (G-1939) | S | nic, może iść od razu | sim |
| 44 | 5 | 0116 6i | tempo pościgu (G-1839), zwalnianie we mgle, dojazd blokady w zwolnionym czasie (G-2099) | M | nic | sim |
| 45 | 5 | 0116 6j | we mgle bez strzałów z okna | S | 6i | sim |
| 46 | 5 | 0116 6k | przeczesywanie ulic | M | nic | sim |
| 47 | 5 | 0116 6l | obława W-3 widzi ją w aucie (G-1869) | M | nic | sim |
| 48 | 5 | 0116 6o | drobne błędy pościgu: G-1856, G-1692, reszta G-1803 (bez G-1894) | M | 6i | sim |
| 49 | 5 | 0116 6p | pomiar balansu i strojenie | M | 6i–6o | sim |
| 50 | 5 | 0101 2a | sprzedawcy stanowisk 1–9 | M | nic | sim i `narrative` |
| 51 | 5 | 0101 2b | godziny pracy | M | 2a | sim |
| 52 | 5 | 0101 2c | wnęka okna w kiosku, sprzedawcy 10–12 | M | 2a | engine/ui/tools |
| 53 | 5 | 0101 2d | handel: kwiaciarnia i naprawa telefonów | M | 2a, 2c | sim i ui |
| 55 | 5 | **0140 E1** | **wyróżnik 3:** Bronka przy wózku, sceny 1 i 2 | S | 0101 2a | sim i `narrative` |
| 56 | 5 | **0140 E2** | sceny 3 i 4 | S | 0140 E1 | sim i `narrative` |
| 57 | 6 | 0133 P2b3 | 10% agresywnych cywilów | S | dwie poprawki z ADR-u | sim |
| 59 | 6 | 0133 P3a | klasa drogi i znaki w tablicy tras | M | nic | engine/ui/tools (`tools`) i sim |
| 60 | 6 | 0133 P3b | pierwszeństwo, ronda, suwak | L | P3a | sim |
| 61 | 6 | 0133 P3c | światła na skrzyżowaniach | L | P3b | sim i engine |
| 62 | 6 | 0133 P4 | korytarz życia, radiowóz przez skrzyżowanie | M | P3b, 0116 6i i 6o | sim |
| 63 | 6 | 0133 P6 | zatrzymanie i postój, art. 49 | S | nic | sim |
| 64 | 6 | 0133 P7 | trolejbus odjeżdża z przystanku | S | P3b | sim |
| 65 | 6 | 0136 5 | wspólny opis uderzającego i lot pieszego, z G-2102 | M | nic | sim |
| 66 | 6 | 0136 6 | `strikePlayer`: obrażenia i rzut | M | 0136 5 | sim |
| 67 | 6 | 0136 7 | czynności i komendy w locie, dwa PR-y | M i M | 0136 6 | sim |
| 68 | 6 | 0136 8 | wrogowie czekają | S | 0136 6 | sim |
| 69 | 6 | 0136 10 | ruch uliczny i spłoszone auta | L | 0136 6 | sim |
| 70 | 6 | 0136 11 | wysiadanie i ostrzeżenie | M | 0136 10 | sim |
| 71 | 6 | 0133 P5 | piesi na przejściach, klakson co 6 s | M | 0136 10 i 11 | sim |
| 72 | 6 | 0136 9 | radiowozy potrącają | M | 0136 6; razem z resztą G-1803 (0116 6o) | sim |
| 73 | 6 | 0136 12 | ragdoll i kamera, dwa PR-y | M i M | 0136 6, H1 P2 i K3 | engine/ui/tools |
| 74 | 6 | 0136 13 | zapis, dźwięk i HUD, dwa PR-y | M i M | 0136 6, H1 P2 i K3 | engine/ui/tools |
| 75 | 6 | 0136 14 | włączenie potrąceń | S | 0136 5–13 | engine/ui/tools |
| 76 | 6 | 0136 15 | strojenie | S | 0136 14 | sim |
| 77 | 6 | 0110 3b1 | skan według rodzaju zlecenia | M | nic | engine/ui/tools |
| 78 | 6 | 0110 3b2 | biuro W-3: cicha droga i załoga zza wieży | M | 3b1 | sim |
| 79 | 6 | 0110 3b3 | nabrzeże: fala poza wzrokiem | M | 3b1 | sim |
| 80 | 6 | 0110 3c | cicha droga przy celu paranoid (G-1851) | S | nic | sim |
| 81 | 6 | 0110 3d | rajd: 15 s także po limicie | S | nic | sim |
| 82 | 7 | 0068 Z3a | Kaplica Zamkowa | M | nic | engine/ui/tools |
| 83 | 7 | 0068 Z3b | Donżon | M | Z3a | engine/ui/tools |
| 84 | 7 | 0068 Z4a | balustrady schodów głównych | S | nic; podesty tych schodów są w main (#2218) | engine/ui/tools |
| 85 | 7 | 0068 Z4b | reflektory, kandelabry, armaty | M | Z4a | engine/ui/tools |
| 86 | 7 | 0068 Z5 | wiadukt i mury rampy | M | nic | engine/ui/tools |
| 87 | 7 | 0068 Z6 | warstwa 2077 | M | Z3b | engine/ui/tools |
| 88 | 7 | 0104 E4a | raport próby Starego Miasta i sztuczna dzielnica poza grafem dla testów | S | nic | engine/ui/tools |
| 89 | 7 | 0104 E4b | cztery skutki próby | M | E4a | engine/ui/tools |
| 90 | 7 | 0104 E4c | Stare Miasto przełączone na graf | M | E4b | engine/ui/tools |
| 91 | 7 | 0104 E5a | wnętrza kwartałów, najpierw Krakowskie | M | E4c | engine/ui/tools |
| 92 | 7 | 0104 E5b | pozostałe dzielnice, PR na dwie | M | E5a | engine/ui/tools |
| 93 | 7 | 0104 E6a | `rectClip` i jeden próg okruchów | S | nic | engine/ui/tools |
| 94 | 7 | 0104 E6b | drogi serwisowe na grafie | M | E4c | engine/ui/tools |
| 95 | 7 | 0104 E6c | usunięcie starych łatek krawężników | M | E5b, E6b | engine/ui/tools |
| 96 | 7 | 0104 E6d | uproszczenie obrysów do 10 cm | S | E6c, 0143 P3-grunt | engine/ui/tools |
| 97 | 7 | 0104 S1 | `walk-blocked` przejmuje sześć kontroli | S | nic | engine/ui/tools |
| 98 | 7 | 0062 T1 | Trybunał | M | zdjęcia czterech ścian; przed 0141 E2 | engine/ui/tools |
| 99 | 7 | 0062 B1 | wieża Bernardynów | S | nic | engine/ui/tools |
| 100 | 7 | 0062 O1 | skan „zabytek bez przepisu” | S | nic | engine/ui/tools |
| 101 | 7 | 0062 O2 | przepis ogólny: kościół i cerkiew | M | O1 | engine/ui/tools |
| 102 | 7 | 0062 O3 | przepis ogólny: gmach i kamienica | M | O2 | engine/ui/tools |
| 103 | 7 | 0062 N1 | zrobione 1.01, #2246: rejestr zabytków: graffiti na 143 domach i 11 domów wątpliwych (ślady zużycia już zdjęte, #2212) | S | nic | engine/ui/tools |
| 104 | 7 | 0062 D1 | Dominikanie z wirydarzem | L | G-079, G-633 | engine/ui/tools |
| 105 | 7 | 0111 3b | dźwięk placu CK i plansze z czynów | M | nic | engine/ui/tools |
| 106 | 7 | 0094 4b-1 | Sztukmistrz: lina i nieruchoma figura | M | nic; przed 0111 3c | engine/ui/tools |
| 107 | 7 | 0111 3c | detal placu CK z Blendera | M | 0094 4b-1 | engine/ui/tools |
| 108 | 7 | 0111 3d | animacje pięciu czynności | M | 0111 3c | engine/ui/tools |
| 109 | 7 | 0111 3e | holo-wystawa nad wirydarzem | S | G-079 | engine/ui/tools |
| 227 | 7 | 0111 3f | datek raz na występ, zapamiętany w zapisie (G-1067); można z 3b | S | nic; nowa wersja zapisu | sim i `persistence` |
| 110 | 7 | 0114 D0 | pełne karty czterech dzielnic | M | kurator | dokumenty |
| 111 | 7 | 0114 D1 | Niecała: scena i zlecenie | M | D0 | sim i `narrative` |
| 112 | 7 | 0114 D2 | Chopina: scena i zlecenie | M | D0 | sim i `narrative` |
| 113 | 7 | 0114 D3 | Dolina Czechówki: scena i zlecenie | M | D0 | sim i `narrative` |
| 114 | 7 | 0114 D4 | Podwale: scena i zlecenie | M | D0 | sim i `narrative` |
| 115 | 7 | 0114 N1 | numery ulic liczone w kaflu | M | nic | engine/ui/tools |
| 116 | 7 | 0114 N2 | dzielnica zgłaszana w jednym miejscu | M | N1 | engine/ui/tools i sim |
| 117 | 7 | 0114 N3 | powrót patroli do 300,25 s po rozroście mapy (G-1752) | M | odpowiedź użytkownika o rewirach; potrzebne przy wznowieniu rozrostu | sim |
| 118 | 7 | 0114 N4 | punkty miasta i ortofotomapa per dzielnica | S | N1 | engine/ui/tools |
| 119 | 8 | **0138 E1** | **wyróżnik 2:** kadr z oczu świadka, tylko z debugowania | M | nic | engine/ui/tools |
| 120 | 8 | **0138 E2** | jeden kadr na zgłoszenie w telefonie | M | 0138 E1 | engine/ui/tools |
| 121 | 8 | **0138 E3** | drugi i trzeci kadr | S | 0138 E2, pomiar na telefonie (0079 E3g) | engine/ui/tools |
| 122 | 8 | **0138 ocena** | użytkownik ogląda kadry i decyduje o dalszym ciągu | bez kodu | 0138 E3 | użytkownik |
| 123 | 8 | **0139 E1** | **wyróżnik 5:** reguła „jedzie przepisowo” i rozpoznanie | M | 0116 G-1894, 6i i 6k | sim |
| 124 | 8 | **0139 E2** | znak przy prędkościomierzu | S | 0139 E1 | engine/ui/tools |
| 125 | 8 | **0139 E3** | zmiana auta poza wzrokiem policji | S | 0139 E1, ocena użytkownika | sim |
| 126 | 8 | **0133 P3d i 0139 E4** | przejazd na czerwonym i quickhack na światła, jeden PR | M | 0133 P3c, 0139 E1 | sim i ui |
| 127 | 8 | 0060 Z1 | silnik zaczepek tekstem, 24 kwestie | M | nic | sim i ui |
| 128 | 8 | 0060 Z2 | przydomek od ulicy, 36 kwestii | M | 0060 Z1 | sim i `narrative` |
| 131 | 8 | **0141 E1** | **wyróżnik 4:** zmiana urazy gangu z rozmowy, `gangMood` i `GangVerdictGiven` | S | nic, może iść wcześniej | sim (`core`) i `narrative` |
| 132 | 8 | **0141 E2** | Sędzia i Pisarz na placu, scena 0 | M | 0062 T1 (Trybunał), kurator | sim, engine i `narrative` |
| 133 | 8 | **0141 E3** | sprawa Akane | M | 0141 E1, E2 | sim i `narrative` |
| 134 | 9 | 0135 1 | Golem v.XIV w tekstach, kwestia Moriego | S | nic | `narrative` i ui |
| 135 | 9 | **0137 E2** | nagłówek „Golem v.XIV” i kwestia przy oknie | S | razem z 0135 1; tekst pokazany użytkownikowi | engine/ui/tools |
| 136 | 9 | 0135 2 | nazwa w kodzie i migracja zapisu | L, mechaniczny | 0135 1, mało otwartych gałęzi; zgoda na hash wersji zapisu jest | wszystkie pakiety |
| 137 | 9 | **0137 E3** | godziny z najdłuższą przerwą na cichej drodze | M | 0110 3c, potem osobna zgoda użytkownika | engine/ui/tools |
| 138 | 9 | 0087 3a | miejsce drukarki w generatorze | S | nic | engine/ui/tools |
| 139 | 9 | 0087 3b | drukarka i rosnąca ściana | M | 3a | engine/ui/tools |
| 140 | 9 | 0087 3c | robot-koparka | S | 3a | engine/ui/tools |
| 141 | 9 | 0094 4b-2 | Sztukmistrz chodzi po linie | S | 0094 4b-1 | engine/ui/tools |
| 145 | 9 | 0084 3a | rozbryzg pod stopą | S | nic | engine/ui/tools |
| 146 | 9 | 0084 3b | kręgi od kropli | S | nic | engine/ui/tools |
| 147 | 9 | 0131 5a | widok: ile osób w środku | S | nic | sim |
| 148 | 9 | 0131 5b | siedzące postacie w autach | M | 5a, H6 | engine/ui/tools |
| 150 | luźne | 0031 H9c | typowany cel zamiast porównania z tekstem | S | nic | sim i ui |
| 151 | luźne | 0031 H6 | podział `babylon-renderer.ts` | M | H1 K4 i P2 | engine/ui/tools |
| 152 | luźne | 0031 H14 | wydzielenie rąk z `camera-rig.ts` | M | H1 P2 | engine/ui/tools |
| 153 | luźne | 0089 8a | test tempa grupy trzech wrogów | S | nic | sim |
| 154 | luźne | 0089 8b | znak przed serią | M | gra użytkownika; nowa wersja zapisu | sim i engine |
| 155 | luźne | 0089 8c | strojenie SMG Hebi | S | 8a, 8b | sim |
| 156 | luźne | 0089 7b | punkty osłon w miejscach zleceń | M na dzielnicę | gra użytkownika, 0110 3b2 i 3b3 | sim |
| 157 | luźne | 0089 7c | strażnik Tessen obchodzi graczkę | M | 7b | sim |
| 228 | luźne | 0132 E13 | limit pamięci modeli w MiB (dawne 0076 5a; G-585, G-590, G-2040) | S | nic | engine/ui/tools |
| 162 | luźne | 0132 E5 | stały krok sprężystych kości | M | nic | engine/ui/tools |
| 200 | luźne | 0132 E8a | Kaito z tego samego kodu, biblioteka części, miary odróżnialności | M | nic (E7 w main) | engine/ui/tools |
| 201 | luźne | 0132 E8b | po jednej: Ume, Ren, Oyaji, Kurosawa, Genzō, Nao | S albo M na postać | E8a; od szóstego pliku E13 | engine/ui/tools |
| 202 | luźne | 0132 E9 | poziom zamożności w kartach postaci, stali bywalcy z poziomem z ręki | M | E8a, K15 | engine/ui/tools |
| 258 | zrobione | 0132 E14a | bielizna jako warstwa podstawowa i ciało Seki bez dziur; `docs/plany/warstwy-ubran.md` (#2274, 02.01) | M | E8s w grze | engine/ui/tools |
| 263 | zrobione | 0132 E14i | kabury i paski na broń na ubranych modelach (#2264, 01.01) | M | E8s w grze | engine/ui/tools |
| 273 | w toku | 0132 E14j | dłoń sięga po broń przy dobyciu i chowaniu (klipy Mixamo), film przed wejściem do gry; `docs/plany/warstwy-ubran.md`, `docs/animacje-mixamo.md` | M | E14i | engine/tools |
| 274 | luźne | 0145 5a | kucanie w ośmiu kierunkach i obrót w kucki z krokami (G-2361); film przed wejściem do gry | M | klipy na Dysku | engine/tools |
| 278 | luźne | 0145 5d | tułów i ręce w kucki, zaraz po nogach; film przed wejściem do gry | M | 0145 5a | engine/tools |
| 275 | luźne | 0145 5b | upadki: głowa od tyłu (G-2360), strzał z boku, śmierć w kucki, razem z G-1153; film przed wejściem do gry | M | 0145 5a | engine/tools |
| 279 | luźne | 0148 R1-R5 | każdy ruch dostaje tyle miejsca, ile potrzebuje: najpierw upadki (G-1153), potem powalenie, trafienia, ciosy (G-2116), zatrzymania i osłony; filmy przed wejściem do gry | L | film 0145 5b | core/sim/engine/tools |
| 276 | luźne | 0145 5c | nogi z długą bronią w ośmiu kierunkach, najpierw policja i strażnicy; film przed wejściem do gry | M | 0145 5a | engine/tools |
| 259 | zrobione | 0132 E14b | brakujące części stroju „Ostatni kurs” (#2277, 02.01) | L | E14a | engine/ui/tools |
| 280 | zrobione | 0132 E14a2 | rysunek stawów, kości i mięśni na ciele Seki (#2287, 02.01) | M | E14b | engine/ui/tools |
| 281 | w toku | 0132 E14b2 | strój Seki dopasowany do ciała i stójka kurtki (G-2405) | M | E14b | engine/ui/tools |
| 260 | luźne | 0132 E14c | strefy, zakrywanie i scalanie warstw w grze | L | E14b | engine/ui/tools |
| 261 | luźne | 0132 E14d + E14e | siedem miejsc w ekwipunku, zapis 71, ekran | M każdy | E14c | engine/ui/tools |
| 262 | luźne | 0132 E14h, E14f, E14g | komentarze przechodniów (S); ubrania katalogu w warstwach; szafa w kapsule | M na partię | E10, E14e, kapsuła | engine/ui/tools |
| 229 | luźne | 0132 K0 | szkielet katalogu modyfikacji | M | nic | engine/ui/tools |
| 230 | luźne | 0132 K1 | trzy pierwsze pozycje katalogu; mierzy, ile trwa partia | M | K0 | engine/ui/tools |
| 231 | luźne | 0132 K1b–K11b | 17 partii katalogu, kolejność i zależności w tabeli ADR-u | M każda | K0, K1 | engine/ui/tools |
| 232 | luźne | 0132 K12–K14 | cztery partie: ręka i noga od stawu, świecąca skóra, laska, żuchwa | M każda | jak w tabeli ADR-u | engine/ui/tools |
| 233 | luźne | 0132 K15 | złożenie: osiem osób z kart | M | K1–K11b | engine/ui/tools |
| 234 | luźne | 0132 E10 | kreator ubrań, z hełmem i kamizelką z 0086 U1 i U2 | L | nic (E3d, E3e i E4 w main) | engine/ui/tools |
| 235 | luźne | 0132 E11 | kurtka Hebi własnej roboty, potem reszta z 11 ubrań | M na partię | E10 | engine/ui/tools |
| 236 | luźne | 0132 E12 | osiem wszczepów z ekwipunku widocznych na Seki | L | E8s, E10, K0 i partie z tymi częściami | engine/ui/tools |
| 237 | luźne | 0132 T1 | nowy tłum: głowy, ciała, fryzury, stroje, wersje L0–L3 | L | K1 | engine/ui/tools |
| 238 | luźne | 0132 T2 | nowy tłum za parametrem startu | L | T1; 0031 H11, jeśli korzysta z `CharacterRig` | engine/ui/tools |
| 239 | luźne | 0132 T3 | pełna biblioteka, zamożność, reguła sąsiedztwa | L | T2 | engine/ui/tools |
| 240 | luźne | 0132 T4 | cień, rzadsze pozy daleko, usypianie zasłoniętych | M | T2 | engine/ui/tools |
| 241 | luźne | 0132 T5 | sprzedawcy i nieruchome figury z tej samej biblioteki | M | T3 | engine/ui/tools |
| 242 | luźne | 0132 T6 | film, ślepa ocena i włączenie | S | T4, T5, E13; zgoda użytkownika | engine/ui/tools |
| 243 | luźne | 0132 T7 | przechodnie, kierowcy, metro, dzieci | L | T6 | engine/ui/tools |
| 165 | luźne | 0086 U3 | jedna tabela kolorów rzadkości | S | nic | engine/ui/tools i `core` |
| 166 | luźne | 0086 U4 | lamówka rzadkości na kurtce | M | U3 | engine/ui/tools i `core` |
| 167 | luźne | 0086 U5 | własny kolor kombinezonu Tessen | S | nic | engine/ui/tools i `core` |
| 172 | luźne | 0099 W1 | karty 52 sklepów | S | nic | dokumenty |
| 173 | luźne | 0099 W2 | drobiazg w 6 sklepach | S | nic | engine/ui/tools |
| 174 | luźne | 0099 W3 | próba połysku w klinice | S | nic | engine/ui/tools |
| 175 | luźne | 0099 W4 | połysk w pokojach z wodą i sklepach | M | W3 powyżej progu | engine/ui/tools |
| 176 | luźne | 0099 W5 | modele bez brył | M | nic | engine/ui/tools |
| 177 | luźne | 0099 W6 | szafki nad ladą, terminal, kubek | M | W2 | engine/ui/tools |
| 178 | luźne | 0099 W7 | food hall: kuchnie, lampiony, wózek | M | nic | engine/ui/tools |
| 244 | luźne | 0031 H7 | scena opisuje się sama (`PlaceScene`), bo blokuje 0099 W8 | M | nic | sim i engine |
| 179 | luźne | 0099 W8 | rzeczy z bryłą, jeden pokój na PR | M każdy | H7 | sim i engine |
| 180 | luźne | 0046 D1 | limity e2e w jednym miejscu z zapadką | S | nic | engine/ui/tools |
| 181 | luźne | 0046 D2 | `touch-layout`: jeden start na plik | M | D1 | engine/ui/tools |
| 182 | luźne | 0046 D3 | `ui-scale` bez ponownego startu | M | D1 | engine/ui/tools |
| 183 | luźne | 0046 D4 | `tiles-memory`, `w3-cover`, `own-car-lamps` | M | D1 | engine/ui/tools |
| 184 | luźne | 0046 D5 | przegląd wyjątków bramki czasu testów | S | nic | engine/ui/tools |
| 185 | luźne | 0046 D6 | przesłanianie dla kamery we wnętrzu | L, najpierw projekt | H6; pomiar 0079 E3g | engine/ui/tools |
| 245 | luźne | 0121 E11 | sekcja „Teraz” pokazuje decyzje z ostatnich 7 dni | S | nic, pierwszy z 0121 | engine/ui/tools |
| 186 | luźne | 0121 E6 | sonda pomija przebiegi bez transkryptu | S | nic | engine/ui/tools |
| 187 | luźne | 0121 E7 | weryfikator czyta diff przed raportem autora | S | nic | dokumenty |
| 188 | luźne | 0121 E8 | budowniczy czyta tylko „Dane do budowy” | S | nic | dokumenty |
| 189 | luźne | 0121 E9 | budżet dla agentów bez roli | S | E6 | dokumenty |
| 190 | luźne | 0121 E10 | powtórka tabeli po 20 agentach na rolę | S | E6–E9; liczone od 28.12 | pomiar |
| 191 | luźne | 0106 E6a | projekt i pomiar trasy autem | S | nic | engine/ui/tools |
| 192 | luźne | 0106 E6b | trasa autem | M | E6a z wynikiem co najmniej 95% par; po 0106 E7 | engine/ui/tools |
| 193 | luźne | backlog, bywalcy PR 1 | flagi poznania i drugie powitanie siedmiu osób | S | nic | `narrative` |
| 194 | luźne | backlog, bywalcy PR 2 | komentarze do dwóch czynów Seki | M | PR 1 | `narrative` |
| 195 | luźne | backlog, bywalcy PR 3 | pięć ostatnich osób z planem dnia | M | PR 1 | sim i `narrative` |
| 246 | po umówionych | 0057 E3 | „Poprzednio” w UI | S | nie obok 0141 E4 | engine/ui/tools |
| 247 | po umówionych | 0057 E4 | „Poprzednio” w aplikacji | M | E3; nie obok 0057 E2a | engine/ui/tools |
| 248 | po umówionych | 0141 E4 | uraza gangu na mapie i przy wejściu do dzielnicy | M | 0141 E1; nie obok 0106 E7 ani 0057 E3 | engine/ui/tools |
| 249 | po umówionych | 0141 E5 | komunikat po zmianie stanu i po wyroku | S | 0141 E4 | engine/ui/tools |
| 250 | po umówionych | 0106 E7 | cicha trasa, 3 PR-y; poniżej 20% par z lepszą drogą po pierwszym reszta nie powstaje | M, M, S | E5a i E5b; drugi PR po 0107 E4e; przed E6b | engine/ui/tools |
| 251 | po umówionych | 0099 W9 | pokoje, które pamiętają: klinika i Koi, 3 PR-y | S, S, M | W8; trzeci PR po H1 K4 i H6 | engine/ui/tools |
| 252 | po umówionych | 0099 W10 | kapsuła na Jezuickiej, mieszkanie Seki, 4 PR-y | M, S, M, S | W9 | engine/ui/tools |
| 264 | luźne | 0146 0 | koszt dzisiejszego dźwięku na telefonie | S | telefon użytkownika | engine/ui/tools |
| 265 | zrobione | 0146 1 | próba: zderzenie, silnik i wentylator z budowy, gra bez zmian, nagrania „przed i po” (#2263, 01.01; odsłuch użytkownika trwa) | M | #2259 | engine/ui/tools |
| 266 | po próbie | 0146 2 | warsztat dźwięków dla użytkownika | M | 0146 1 | engine/ui/tools |
| 267 | po próbie | 0146 3a, 3b, 3c | nagrywanie sceny; port zna zdarzenie i spis wszystkich dźwięków; odległość, tłumik, zwolnienie czasu | S, M, M | nic | engine/ui/tools |
| 268 | po próbie | 0146 4, 5, 6, 7 | dzisiejsza cisza: potrącenie, kula w ścianę, trolejbus i metro, hovercary i drony | S, M, M, M | 0146 1, 3b | engine/ui/tools |
| 269 | po próbie | 0146 8, 9, 10 | zderzenia auta; deszcz i pomiar na telefonie; kroki (zamiast 0060 D1) | M każdy | 0146 3c | engine/ui/tools |
| 270 | po próbie | 0146 11, 12 | strzały; walka wręcz i ciało | L, M | 0146 9 | engine/ui/tools |
| 271 | po próbie | 0146 13, 14, 15 | silnik auta gracza; opony i mokra jezdnia; auta z ruchu i syrena | L, M, M | 0146 9 | engine/ui/tools |
| 272 | po próbie | 0146 16 do 22 | mechanizmy i drzwi; wybuch i W-3; interfejs i hakowanie; ulica (zamiast 0060 D2); ludzie; pogłos; domknięcie | M każdy, 22 S | 0146 11 | engine/ui/tools |
| 277 | w toku | 0147 | nowy HUD wybrany przez użytkownika (1.01): spokój A ze strzałką i pierścieniem, walka D, samochód B, minimapa zostaje; etapy E1-E5 za `?hud=nowy`, film przed włączeniem | L | po drobnych pozycjach pełnej mocy i Seki oraz animacjach (użytkownik 2.01) | ui, app |

## Co blokuje użytkownik
- **Odpowiedzi (31.12):** nic nie czeka. Rozstrzygnięte: graffiti znika z zabytków i powstaje od nowa (0143 P3i), stary mundurek Seki odpada, po montażu wszczepu zmieniają się oczy i ręce albo część na karku (0132 E8s i E12), rewiry patroli będą krótsze (0114 N3).
- **Przed 0143 P2:** dwa kadry (klinika i deptak), farba w całości, słabsza albo wcale, światło neonów na postaciach.
- **Zdjęcia:** cztery ściany Trybunału (0062 T1, od niego zależy 0141 E2), jeśli nie znajdzie się zdjęć na czystej licencji.
- **Telefon:** pomiar 0079 E3g i klucz podpisu APK (0079 E3f).
- **Gra i filmy:** walka w W-3 (0089 8b, 7b), arkusz nowej Seki (0132 E8s), ocena kadrów świadka (0138).

## Projekty z 23.12 (wiersze „po umówionych”)
Projekty po krytyce leżą w `docs/plany/pomysly-23-12/`: `poprzednio.md` (0057 E3, E4), `uraza.md` (0141 E1, E4, E5), `cicha-trasa.md` (0106 E7), `pokoje.md` (0099 W9), `kapsula.md` (0099 W10). Żaden nie zmienia zapisu ani złotego hasha.
- **Kolizje:** cicha trasa i uraza zmieniają ten sam panel mapy (także 0107 E4e), „Poprzednio” i uraza ten sam typ komunikatu; robić po kolei.

## Odchudzanie miasta
Plan i wyniki: `docs/plany/odchudzanie-miasta.md` i pomiary w ADR-0079. Klatkę trzyma karta, więc dalszy ciąg to 0079 E3g i E3h.
