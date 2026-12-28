# Kolejka etapów z otwartych ADR-ów (22.12)

Jedna lista etapów, które zostały w `docs/adr` (195 na starcie 22.12; wiersz znika po scaleniu, numery zostają). Kroki 1–9 to kolejność z sekcji 6 przeglądu (`docs/plany/przeglad-adr-22-12.md`), przyjęta przez użytkownika 22.12 (`docs/decyzje.md`, „Przegląd otwartych ADR-ów: osiem odpowiedzi”). Wyróżniki są pogrubione. Zakres, liczby i test przyjęcia każdego etapu są w jego ADR-ze, w sekcji „Dane do budowy (22.12)”; gdy ta tabela mówi co innego niż ADR, obowiązuje ADR. Po scaleniu etapu wykreśl jego wiersz tutaj i w ADR-ze.

## Jak czytać
- **Od 23.12 generator postaci (0132) ma jedno stałe miejsce**, aż Mori i Seki będą w grze (`docs/decyzje.md`, zgody z 23.12, pkt 10); reszta kolejki korzysta z dwóch pozostałych.
- **Dwa miejsca na ADR-y naraz, w rozłącznych obszarach:** jedno bierze najwyższy wolny wiersz „sim”, drugie najwyższy wolny „engine/ui/tools”. Wiersz z dwoma obszarami zajmuje oba. Trzecie miejsce jest na glitche.
- **Wolny** znaczy: wszystko z kolumny „Zależy od” jest w main. Zablokowany wiersz się omija, a nie czeka na niego.
- **Krok „luźne”** nie ma miejsca w sekcji 6. Takie etapy wypełniają obszar, w którym nic innego nie jest wolne. Kolejność między ADR-ami w tej grupie jest umowna.
- Rozmiary: S mały, M średni, L duży PR; ocena z kodu, nie w dniach.

## Zasady wspólne
- **Wersja zapisu.** Na main jest 70 (23.12). Bierze następną wolną ten PR, który wejdzie pierwszy, a reszta przesuwa numer przy aktualizacji gałęzi. Czekają: paczka „załoga w środku” (G-1391, pierwsza w kolejce), 0106 E3, 0089 8b, 0135 etap 2 oraz G-1500 i G-1366 pkt 2, które można dołączyć do najbliższego podbicia.
- **Złoty hash (od 23.12 zgoda ogólna na przyjęte zmiany i naprawy z rejestru, `docs/decyzje.md`).** Wcześniej: Zgoda z 22.12 obejmuje tylko tempo radiowozu (0116 6i), śliską jezdnię (0116 6n), cichą drogę (0110 3c) oraz zwalnianie we mgle w tym samym PR-ze co tempo. Gdy hash zmienia wyłącznie numer wersji zapisu, zgoda jest ogólna. Każda inna zmiana hasha zatrzymuje PR i wraca do użytkownika.
- **H4 zrobione 23.12 (#2038):** cztery moduły, siatka 15 zapisów krok po kroku. Dług na później: to samo zerowanie „nowej drogi” jednostki jest napisane trzy razy (`police-stages.ts`, `police-pursuit.ts`, `police-block.ts`); siatka nie widzi jazdy bez załogi (dokłada ją H5) ani ustawienia blokady z drugiej strony (`lineUp(..., false)`).
- **H5 zrobione 23.12 (#2044):** `traffic-system.ts` 785 → 57 linii, pięć modułów, siatka 23 scen; `pushOut` czeka w `traffic-push.ts` na 0136 E1. Otwarte: G-2036, G-2037.
- **0132 E3 zrobione 23.12 (#2045):** karta Moriego z liczbami głowy; E3b (głowa) w toku.
- **0143 P1 w main za `?look=` 23.12 (#2048), etap nie zamknięty:** przed P2 zostają migotanie w ruchu (10,8 → 12,6% pikseli), udział cieni (nocą do −0,9 pkt, w dzień 8,2 → 3,4% na oczach gracza) i przerywana kreska na ramie drzwi Ramen. Cienie poprawia P1b.
- **Koszt miasta na telefonie (23.12):** pierwsze wolne miejsce poza generatorem bierze próba, która jednym adresem mierzy na telefonie koszt cienia, kreski, efektów, mebli i symulacji (ADR-0079 §3, G-2042). Od wyniku zależy, co odchudzamy.
- **H4 i H5:** zgoda użytkownika 23.12, najpierw policja, bez rozmowy przed startem. H2, H7, H11, H12, H13 i H15 dzielimy, gdy blokują zaplanowaną pracę (zgoda 23.12).
- **Glitche obok:** G-1391 odblokowuje H4, 0116 6l i 0131 5a; G-079 odblokowuje 0062 D1 i 0111 3e; G-1982 odblokowuje 0107 E4b.
- **Poza kolejką:** głosy (0060 G) czekają na decyzję użytkownika, rozrost mapy (0114) na warunki wznowienia z ADR-u.

## Kolejność
| Lp. | Krok | Etap | Zakres | Rozmiar | Zależy od | Obszar |
|---|---|---|---|---|---|---|
| 2 | 1 | 0136 0 | sonda gotowa (PR #2024), bramki 1, 2 i 5 spełnione | S | nic | sim |
| 3 | 2 | 0125 4b2a | obraz ciężkiego ciosu, trzech kopnięć i uniku | M | nic; przed P2 z H1 | engine/ui/tools |
| 4 | 2 | 0125 4b2b1 | klipy ciosów NPC | S | 4b2a | engine/ui/tools |
| 5 | 2 | 0125 4b2b2 | osiłek w trzech miejscach i zaczepka | M | 4b2b1 | sim i engine |
| 6 | 2 | 0125 4b2c | klip po postrzale ogłuszonego, śmierć w powaleniu (G-1366) | S | 4b2a | engine/ui/tools |
| 7 | 2 | 0075 3 | zabicie w chwycie 0,8 s, potem ADR do archiwum | M | 0125 4b2a; nie razem z P2 z H1 | sim i engine |
| 8 | 2 | **0137 E1** | **wyróżnik 1:** prognoza w oknie czekania | M | nic (#2017 scalone) | engine/ui/tools i `core` |
| 9 | 3 | 0031 H1 K1 | test kolejności resetu | S | nic | engine/ui/tools |
| 10 | 3 | 0031 H1 K2 | lista części sesji `SESSION_PARTS` | M | K1 | engine/ui/tools |
| 11 | 3 | 0031 H1 K4 | silnik: tabela `AFTER_CLEAR` | M | nic | engine/ui/tools |
| 12 | 3 | 0031 H1 P1 | nowa gra bez starego telefonu, wyjście z ładowania | M | K2 | engine/ui/tools |
| 13 | 3 | 0031 H1 P3 | rodzaj `heat` w opisie efektu | S | K2 | engine/ui/tools |
| 14 | 3 | 0031 H1 P4 | numer gry i startu, spóźnione odczyty odpadają | M | K2 | engine/ui/tools |
| 15 | 3 | 0031 H1 P2 | `CameraRig.clear()` | M | K4, 0125 4b2a | engine/ui/tools |
| 16 | 3 | 0031 H1 K3 | test całości po wczytaniu | M | K2, K4, na końcu H1 | engine/ui/tools |
| 17 | 3 | 0136 1 | wypychanie z aut, `pushOut` do osobnego pliku | M | nic | sim |
| 18 | 3 | 0136 2 | kontrakty zdarzeń | S | nic | sim (`core`) |
| 19 | 3 | 0136 3 | przeniesienia bez zmiany zachowania | M | nic | sim |
| 20 | 3 | 0136 4a | zwolniony czas aut (G-1863) | M | nic; przed 0116 6i | sim |
| 21 | 3 | 0136 4b | zderzenia w czasie świata | M | 4a | sim |
| 22 | 4 | 0106 E5a | GPS: wyjście z budynku na tej samej kondygnacji | M | nic | engine/ui/tools |
| 23 | 4 | 0106 E5b | GPS: piętra i podziemia | M | E5a | engine/ui/tools |
| 24 | 4 | 0106 E5c | GPS: węzły dla miejsc bez grafu | M | E5a; zgoda na hash, jeśli drgnie | sim |
| 25 | 4 | 0106 E3 | znacznik w zapisie | S | H1 K2; nowa wersja zapisu | engine/ui/tools i `core` |
| 26 | 4 | 0107 E4a | wykrycie urządzenia | S | nic | engine/ui/tools |
| 27 | 4 | 0107 E4b | znaki przycisków w HUD | M | E4a, klawisze z G-1982 | engine/ui/tools |
| 28 | 4 | 0107 E4c | ekran sterowania z kolumną pada | S | E4b | engine/ui/tools |
| 29 | 4 | 0107 E4d | breach z krzyżaka (G-1953) | S | E4a | engine/ui/tools |
| 30 | 4 | 0107 E4e | mapa miasta z gałki (G-1954) | S | E4a | engine/ui/tools |
| 31 | 4 | 0107 E4f | quickhacki i kierunkowskazy z pada | M | E4b, wybór przycisków przez użytkownika | engine/ui/tools |
| 32 | 4 | 0079 E3a | przycisk „Zmierz wydajność” | M | nic | engine/ui/tools |
| 33 | 4 | 0079 E3b | 15 minut z telefonem | S, bez kodu | E3a, użytkownik z telefonem | pomiar |
| 34 | 4 | 0079 E3c | korekta progów z raportu | S | E3b | engine/ui/tools |
| 35 | 4 | 0079 E3d | limit klatek 30, opcja 60 | S | E3b | engine/ui/tools |
| 36 | 4 | 0079 E3e | automatyczna jakość | M | E3c, E3d | engine/ui/tools |
| 37 | 4 | 0079 E3f | pierwsze wydanie z podpisanym APK | S | klucz podpisu od użytkownika | engine/ui/tools |
| 38 | 4 | 0057 E2a | ekran ładowania przed budową symulacji | M | H1 P1 i P4 | engine/ui/tools |
| 39 | 4 | 0057 E2b | shadery podglądu postaci przy ładowaniu | S | nic | engine/ui/tools |
| 40 | 4 | 0057 E2c | raport czasu startu w CI | S | E2a | engine/ui/tools |
| 41 | 5 | 0116 6m | wzrok nad dachem auta (G-1390) | S | nic, może iść od razu | sim |
| 42 | 5 | 0116 6n | śliska jezdnia (G-1939) | S | nic, może iść od razu; zgoda na hash jest | sim |
| 43 | 5 | 0116 H4 | **zrobione 23.12 (#2038)**: podział wezwań policji bez zmiany zachowania | L | paczka „załoga w środku” (G-1391) | sim |
| 44 | 5 | 0116 6i | tempo pościgu (G-1839) i zwalnianie we mgle | M | H4, 0136 4a; zgoda na hash tempa jest | sim |
| 45 | 5 | 0116 6j | we mgle bez strzałów z okna | S | 6i | sim |
| 46 | 5 | 0116 6k | przeczesywanie ulic | M | H4 | sim |
| 47 | 5 | 0116 6l | obława W-3 widzi ją w aucie (G-1869) | M | G-1391, H4 | sim |
| 48 | 5 | 0116 6o | drobne błędy pościgu | M | H4, 6i | sim |
| 49 | 5 | 0116 6p | pomiar balansu i strojenie | M | 6i–6o | sim |
| 50 | 5 | 0101 2a | sprzedawcy stanowisk 1–9 | M | nic | sim i `narrative` |
| 51 | 5 | 0101 2b | godziny pracy | M | 2a | sim |
| 52 | 5 | 0101 2c | wnęka okna w kiosku, sprzedawcy 10–12 | M | 2a | engine/ui/tools |
| 53 | 5 | 0101 2d | handel: kwiaciarnia i naprawa telefonów | M | 2a, 2c | sim i ui |
| 54 | 5 | 0101 2e | wygląd sprzedawców według branży | S | nic | engine/ui/tools |
| 55 | 5 | **0140 E1** | **wyróżnik 3:** Bronka przy wózku, sceny 1 i 2 | S | 0101 2a | sim i `narrative` |
| 56 | 5 | **0140 E2** | sceny 3 i 4 | S | 0140 E1 | sim i `narrative` |
| 57 | 6 | 0133 P2b3 | 10% agresywnych cywilów | S | dwie poprawki z ADR-u | sim |
| 58 | 6 | 0133 H5 | podział ruchu bez zmiany zachowania; przejmuje przeniesienie `pushOut` z 0136 etapu 1 | M | H4 (PR #2038) | sim |
| 59 | 6 | 0133 P3a | klasa drogi i znaki w tablicy tras | M | nic | engine/ui/tools (`tools`) i sim |
| 60 | 6 | 0133 P3b | pierwszeństwo, ronda, suwak | L | H5, P3a | sim |
| 61 | 6 | 0133 P3c | światła na skrzyżowaniach | L | P3b | sim i engine |
| 62 | 6 | 0133 P4 | korytarz życia, radiowóz przez skrzyżowanie | M | P3b, 0116 6i i 6o | sim |
| 63 | 6 | 0133 P6 | zatrzymanie i postój, art. 49 | S | nic | sim |
| 64 | 6 | 0133 P7 | trolejbus odjeżdża z przystanku | S | P3b | sim |
| 65 | 6 | 0136 5 | wspólny opis uderzającego | M | 0136 4b | sim |
| 66 | 6 | 0136 6 | `strikePlayer`: obrażenia i rzut | M | 0136 2, 3, 5 (bramki spełnione 22.12) | sim |
| 67 | 6 | 0136 7 | czynności i komendy w locie, dwa PR-y | M i M | 0136 6 | sim |
| 68 | 6 | 0136 8 | wrogowie czekają | S | 0136 6 | sim |
| 69 | 6 | 0136 10 | ruch uliczny i spłoszone auta | L | 0136 6; po H5, bo te same pliki | sim |
| 70 | 6 | 0136 11 | wysiadanie i ostrzeżenie | M | 0136 3, 10 | sim |
| 71 | 6 | 0133 P5 | piesi na przejściach, klakson co 6 s | M | H5, 0136 10 i 11 | sim |
| 72 | 6 | 0136 9 | radiowozy potrącają | M | 0136 4b, 6, H4 | sim |
| 73 | 6 | 0136 12 | ragdoll i kamera, dwa PR-y | M i M | 0136 6, H1 P2 i K3 | engine/ui/tools |
| 74 | 6 | 0136 13 | zapis, dźwięk i HUD, dwa PR-y | M i M | 0136 6, H1 P2 i K3 | engine/ui/tools |
| 75 | 6 | 0136 14 | włączenie potrąceń | S | 0136 0–13 | engine/ui/tools |
| 76 | 6 | 0136 15 | strojenie | S | 0136 14 | sim |
| 77 | 6 | 0110 3b1 | skan według rodzaju zlecenia | M | nic | engine/ui/tools |
| 78 | 6 | 0110 3b2 | biuro W-3: cicha droga i załoga zza wieży | M | 3b1 | sim |
| 79 | 6 | 0110 3b3 | nabrzeże: fala poza wzrokiem | M | 3b1 | sim |
| 80 | 6 | 0110 3c | cicha droga przy celu paranoid (G-1851) | S | nic; zgoda na hash jest | sim |
| 81 | 6 | 0110 3d | rajd: 15 s także po limicie | S | nic | sim |
| 82 | 7 | 0068 Z3a | Kaplica Zamkowa | M | nic | engine/ui/tools |
| 83 | 7 | 0068 Z3b | Donżon | M | Z3a | engine/ui/tools |
| 84 | 7 | 0068 Z4a | balustrady schodów głównych | S | nic | engine/ui/tools |
| 85 | 7 | 0068 Z4b | reflektory, kandelabry, armaty | M | Z4a | engine/ui/tools |
| 86 | 7 | 0068 Z5 | wiadukt i mury rampy | M | nic | engine/ui/tools |
| 87 | 7 | 0068 Z6 | warstwa 2077 | M | Z3b | engine/ui/tools |
| 88 | 7 | 0104 E4a | raport próby Starego Miasta | S | nic | engine/ui/tools |
| 89 | 7 | 0104 E4b | cztery skutki próby | M | E4a | engine/ui/tools |
| 90 | 7 | 0104 E4c | Stare Miasto przełączone na graf | M | E4b | engine/ui/tools |
| 91 | 7 | 0104 E5a | wnętrza kwartałów, najpierw Krakowskie | M | E4c | engine/ui/tools |
| 92 | 7 | 0104 E5b | pozostałe dzielnice, PR na dwie | M | E5a | engine/ui/tools |
| 93 | 7 | 0104 E6a | `rectClip` i jeden próg okruchów | S | nic | engine/ui/tools |
| 94 | 7 | 0104 E6b | drogi serwisowe na grafie | M | E4c | engine/ui/tools |
| 95 | 7 | 0104 E6c | usunięcie starych łatek krawężników | M | E5b, E6b | engine/ui/tools |
| 96 | 7 | 0104 E6d | uproszczenie obrysów do 10 cm | S | E6c | engine/ui/tools |
| 97 | 7 | 0104 S1 | `walk-blocked` przejmuje sześć kontroli | S | nic | engine/ui/tools |
| 98 | 7 | 0062 T1 | Trybunał | M | zdjęcia czterech ścian; przed 0141 E2 | engine/ui/tools |
| 99 | 7 | 0062 B1 | wieża Bernardynów | S | nic | engine/ui/tools |
| 100 | 7 | 0062 O1 | skan „zabytek bez przepisu” | S | nic | engine/ui/tools |
| 101 | 7 | 0062 O2 | przepis ogólny: kościół i cerkiew | M | O1 | engine/ui/tools |
| 102 | 7 | 0062 O3 | przepis ogólny: gmach i kamienica | M | O2 | engine/ui/tools |
| 103 | 7 | 0062 N1 | rejestr NID w imporcie | S | licencja zbioru | engine/ui/tools |
| 104 | 7 | 0062 D1 | Dominikanie z wirydarzem | L | G-079, G-633 | engine/ui/tools |
| 105 | 7 | 0111 3b | dźwięk placu CK i plansze z czynów | M | plansze po H1 | engine/ui/tools |
| 106 | 7 | 0094 4b-1 | Sztukmistrz: lina i nieruchoma figura | M | nic; przed 0111 3c | engine/ui/tools |
| 107 | 7 | 0111 3c | detal placu CK z Blendera | M | 0094 4b-1 | engine/ui/tools |
| 108 | 7 | 0111 3d | animacje pięciu czynności | M | 0111 3c | engine/ui/tools |
| 109 | 7 | 0111 3e | holo-wystawa nad wirydarzem | S | G-079 | engine/ui/tools |
| 110 | 7 | 0114 D0 | pełne karty czterech dzielnic | M | kurator | dokumenty |
| 111 | 7 | 0114 D1 | Niecała: scena i zlecenie | M | D0 | sim i `narrative` |
| 112 | 7 | 0114 D2 | Chopina: scena i zlecenie | M | D0 | sim i `narrative` |
| 113 | 7 | 0114 D3 | Dolina Czechówki: scena i zlecenie | M | D0 | sim i `narrative` |
| 114 | 7 | 0114 D4 | Podwale: scena i zlecenie | M | D0 | sim i `narrative` |
| 115 | 7 | 0114 N1 | numery ulic liczone w kaflu | M | nic | engine/ui/tools |
| 116 | 7 | 0114 N2 | dzielnica zgłaszana w jednym miejscu | M | N1 | engine/ui/tools i sim |
| 117 | 7 | 0114 N3 | patrole w strefach zamieszkania (G-1752) | M | nic; pomiar na próbnej dzielnicy | sim |
| 118 | 7 | 0114 N4 | punkty miasta i ortofotomapa per dzielnica | S | N1 | engine/ui/tools |
| 119 | 8 | **0138 E1** | **wyróżnik 2:** kadr z oczu świadka, tylko z debugowania | M | nic | engine/ui/tools |
| 120 | 8 | **0138 E2** | jeden kadr na zgłoszenie w telefonie | M | 0138 E1, H1 | engine/ui/tools |
| 121 | 8 | **0138 E3** | drugi i trzeci kadr | S | 0138 E2, pomiar na telefonie (0079 E3b) | engine/ui/tools |
| 122 | 8 | **0138 ocena** | użytkownik ogląda kadry i decyduje o dalszym ciągu | bez kodu | 0138 E3 | użytkownik |
| 123 | 8 | **0139 E1** | **wyróżnik 5:** reguła „jedzie przepisowo” i rozpoznanie | M | 0116 H4, 6i, 6k, 0136 4a | sim |
| 124 | 8 | **0139 E2** | znak przy prędkościomierzu | S | 0139 E1 | engine/ui/tools |
| 125 | 8 | **0139 E3** | zmiana auta poza wzrokiem policji | S | 0139 E1, ocena użytkownika | sim |
| 126 | 8 | **0133 P3d i 0139 E4** | przejazd na czerwonym i quickhack na światła, jeden PR | M | 0133 P3c, 0139 E1 | sim i ui |
| 127 | 8 | 0060 Z1 | silnik zaczepek tekstem, 24 kwestie | M | H1 | sim i ui |
| 128 | 8 | 0060 Z2 | przydomek od ulicy, 36 kwestii | M | 0060 Z1 | sim i `narrative` |
| 129 | 8 | 0060 D1 | kroki na bruku, metalu, w kałuży, we wnętrzu | M | nic | engine/ui/tools |
| 130 | 8 | 0060 D2 | źródła dźwięku na ulicy | M | nic; razem z długiem kart (backlog) | engine/ui/tools |
| 131 | 8 | **0141 E1** | **wyróżnik 4:** zmiana urazy gangu z rozmowy | S | nic, może iść wcześniej | sim (`core`) i `narrative` |
| 132 | 8 | **0141 E2** | Sędzia i Pisarz na placu, scena 0 | M | kurator | sim, engine i `narrative` |
| 133 | 8 | **0141 E3** | sprawa Akane | M | 0141 E1, E2 | sim i `narrative` |
| 134 | 9 | 0135 1 | Golem v.XIV w tekstach, kwestia Moriego | S | nic | `narrative` i ui |
| 135 | 9 | **0137 E2** | nagłówek „Golem v.XIV” i kwestia przy oknie | S | 0137 E1, 0135 1 | engine/ui/tools |
| 136 | 9 | 0135 2 | nazwa w kodzie i migracja zapisu | L, mechaniczny | 0135 1, mało otwartych gałęzi; zgoda na hash wersji zapisu jest | wszystkie pakiety |
| 137 | 9 | **0137 E3** | godziny z najdłuższą przerwą na cichej drodze | M | 0137 E1, 0110 3c, osobna zgoda użytkownika | engine/ui/tools |
| 138 | 9 | 0087 3a | miejsce drukarki w generatorze | S | nic | engine/ui/tools |
| 139 | 9 | 0087 3b | drukarka i rosnąca ściana | M | 3a | engine/ui/tools |
| 140 | 9 | 0087 3c | robot-koparka | S | 3a | engine/ui/tools |
| 141 | 9 | 0094 4b-2 | Sztukmistrz chodzi po linie | S | 0094 4b-1 | engine/ui/tools |
| 142 | 9 | 0084 2a | kadr testowy z kałużą (G-1128) | S | nic | engine/ui/tools |
| 143 | 9 | 0084 2b | paralaksa sondy | M | 2a | engine/ui/tools |
| 144 | 9 | 0084 2c | Fresnel w stopniach | S | 2b | engine/ui/tools |
| 145 | 9 | 0084 3a | rozbryzg pod stopą | S | nic | engine/ui/tools |
| 146 | 9 | 0084 3b | kręgi od kropli | S | 2a | engine/ui/tools |
| 147 | 9 | 0131 5a | widok: ile osób w środku | S | G-1391 (`crewInside`) | sim |
| 148 | 9 | 0131 5b | siedzące postacie w autach | M | 5a, H6 | engine/ui/tools |
| 149 | luźne | 0031 H9b | zapisy z aplikacji komendą | S | nic | engine/ui/tools |
| 150 | luźne | 0031 H9c | typowany cel zamiast porównania z tekstem | S | nic | sim i ui |
| 151 | luźne | 0031 H6 | podział `babylon-renderer.ts` | M | H1 K4 i P2 | engine/ui/tools |
| 152 | luźne | 0031 H14 | wydzielenie rąk z `camera-rig.ts` | M | H1 P2 | engine/ui/tools |
| 153 | luźne | 0089 8a | test tempa grupy trzech wrogów | S | nic | sim |
| 154 | luźne | 0089 8b | znak przed serią | M | gra użytkownika; nowa wersja zapisu | sim i engine |
| 155 | luźne | 0089 8c | strojenie SMG Hebi | S | 8a, 8b | sim |
| 156 | luźne | 0089 7b | punkty osłon w miejscach zleceń | M na dzielnicę | gra użytkownika, 0110 3b2 i 3b3 | sim |
| 157 | luźne | 0089 7c | strażnik Tessen obchodzi graczkę | M | 7b | sim |
| 158 | luźne | 0132 E3 | karta i rysunek Moriego w nowym stylu, z modyfikacją | M | nic | engine/ui/tools |
| 159 | luźne | 0132 E4 | **zrobione 28.12 (#2144)**: ciało, dłonie, ubranie, szkielet z wagami, eksport | L | E3b przyjęte przez użytkownika | engine/ui/tools |
| 160 | luźne | 0132 E6 | jeden atlas, kolor ubrania, samogłoski | M | E4 | engine/ui/tools |
| 161 | luźne | 0132 E7 | Mori w grze, ocena na zrzutach | S | E6, użytkownik | engine/ui/tools |
| 162 | luźne | 0132 E5 | stały krok sprężystych kości | M | nic, nie blokuje E7 | engine/ui/tools |
| 196 | luźne | 0132 P1 | próba ręki w czterech poziomach zamożności, w toku | S | nic | dokumenty |
| 197 | luźne | 0132 E0 | obsada bez generatora: krawaty, włosy, stroje dzieci, Archiwistka | S | pytanie 6 z ADR-u | engine/ui/tools i sim |
| 198 | luźne | 0132 E2b | podgląd w stylu gry, stałe arkusze, raport liczbowy, ślepa ocena | M | nic | engine/ui/tools |
| 199 | luźne | 0132 E3b | głowa Moriego na dzisiejszym ciele, zrzuty z kliniki | M | E2b, E3, pytanie 5 z ADR-u | engine/ui/tools |
| 200 | luźne | 0132 E8a | Kaito z tego samego kodu, biblioteka części, miary odróżnialności | M | E7 | engine/ui/tools |
| 201 | luźne | 0132 E8b | po jednej: Ume, Ren, Oyaji, Kurosawa, Genzō, Nao | S albo M na postać | E8a; od szóstego pliku 0076 5a | engine/ui/tools |
| 202 | luźne | 0132 E9 | poziomy zamożności jako parametr części mechanicznych | M | P1, E8a | engine/ui/tools |
| 163 | luźne | 0086 U1 | hełm | M | nic | engine/ui/tools |
| 164 | luźne | 0086 U2 | kamizelka z płytami | M | U1 | engine/ui/tools |
| 165 | luźne | 0086 U3 | jedna tabela kolorów rzadkości | S | nic | engine/ui/tools i `core` |
| 166 | luźne | 0086 U4 | lamówka rzadkości na kurtce | M | U3 | engine/ui/tools i `core` |
| 167 | luźne | 0086 U5 | własny kolor kombinezonu Tessen | S | nic | engine/ui/tools i `core` |
| 168 | luźne | 0086 U6 | drugi krój kurtki | M | U2 | engine/ui/tools |
| 169 | luźne | 0076 5a | limit modeli w MiB | S | nic | engine/ui/tools |
| 170 | luźne | 0076 5b | komplet modeli 512 px dla `low` | M | 5a | engine/ui/tools |
| 171 | luźne | 0076 6 | modele zamiast figur blisko kamery | L | H11 (bez decyzji) i pomiar | engine/ui/tools |
| 172 | luźne | 0099 W1 | karty 52 sklepów | S | nic | dokumenty |
| 173 | luźne | 0099 W2 | drobiazg w 6 sklepach | S | nic | engine/ui/tools |
| 174 | luźne | 0099 W3 | próba połysku w klinice | S | nic | engine/ui/tools |
| 175 | luźne | 0099 W4 | połysk w pokojach z wodą i sklepach | M | W3 powyżej progu | engine/ui/tools |
| 176 | luźne | 0099 W5 | modele bez brył | M | nic | engine/ui/tools |
| 177 | luźne | 0099 W6 | szafki nad ladą, terminal, kubek | M | W2 | engine/ui/tools |
| 178 | luźne | 0099 W7 | food hall: kuchnie, lampiony, wózek | M | nic | engine/ui/tools |
| 179 | luźne | 0099 W8 | rzeczy z bryłą, jeden pokój na PR | M każdy | zgoda na hash; po H7, jeśli zostanie zatwierdzony | sim i engine |
| 180 | luźne | 0046 D1 | limity e2e w jednym miejscu z zapadką | S | nic | engine/ui/tools |
| 181 | luźne | 0046 D2 | `touch-layout`: jeden start na plik | M | D1 | engine/ui/tools |
| 182 | luźne | 0046 D3 | `ui-scale` bez ponownego startu | M | D1 | engine/ui/tools |
| 183 | luźne | 0046 D4 | `tiles-memory`, `w3-cover`, `own-car-lamps` | M | D1 | engine/ui/tools |
| 184 | luźne | 0046 D5 | przegląd wyjątków bramki czasu testów | S | nic | engine/ui/tools |
| 185 | luźne | 0046 D6 | przesłanianie dla kamery we wnętrzu | L, najpierw projekt | H6; pomiar 0079 E3b | engine/ui/tools |
| 186 | luźne | 0121 E6 | sonda pomija przebiegi bez transkryptu | S | nic | engine/ui/tools |
| 187 | luźne | 0121 E7 | weryfikator czyta diff przed raportem autora | S | nic | dokumenty |
| 188 | luźne | 0121 E8 | budowniczy czyta tylko „Dane do budowy” | S | ten porządek ADR-ów w main | dokumenty |
| 189 | luźne | 0121 E9 | budżet dla agentów bez roli | S | E6 | dokumenty |
| 190 | luźne | 0121 E10 | powtórka tabeli po 20 agentach na rolę | S | E6–E9 | pomiar |
| 191 | luźne | 0106 E6a | projekt i pomiar trasy autem | S | H5 | engine/ui/tools |
| 192 | luźne | 0106 E6b | trasa autem | M | E6a z wynikiem co najmniej 95% par | engine/ui/tools |
| 193 | luźne | backlog, bywalcy PR 1 | flagi poznania i drugie powitanie siedmiu osób | S | nic | `narrative` |
| 194 | luźne | backlog, bywalcy PR 2 | komentarze do dwóch czynów Seki | M | PR 1 | `narrative` |
| 195 | luźne | backlog, bywalcy PR 3 | pięć ostatnich osób z planem dnia | M | PR 1 | sim i `narrative` |

## Co blokuje użytkownik
- **Decyzje:** wariant Bramy Krakowskiej wybrany 23.12: złota rysa z murem ze światła (0143).
- **Zdjęcia:** cztery ściany Trybunału (0062 T1), jeśli nie znajdzie się zdjęć na czystej licencji.
- **Telefon:** 15 minut pomiaru (0079 E3b) i klucz podpisu APK (0079 E3f).
- **Gra:** walka w W-3 (0089 8b, 7b) i ocena kadrów świadka (0138).

## Dopisane 23.12 (decyzja użytkownika, za rzeczami umówionymi)
Projekty po krytyce (23.12) leżą w `docs/plany/pomysly-23-12/`. Żaden nie zmienia zapisu ani złotego hasha.
- **„Poprzednio”** (0057, `poprzednio.md`): 2 PR-y (ui, app). Drugi po H1 P4 i nie obok 0057 E2a, te same pliki wczytywania.
- **Uraza gangu** (0141, `uraza.md`): 3 PR-y, pierwszy razem z 0141 E1 i dopiskiem w ADR-ze (`GangVerdictGiven`, znaczenie `gang_hostile`).
- **Cicha trasa** (0106, `cicha-trasa.md`): 3 PR-y, po 0106 E5a i E5b, przed E6b. Po PR 1 pomiar; poniżej 20% par z lepszą drogą reszta nie powstaje.
- **Pokoje, które pamiętają** (0099, `pokoje.md`): klinika i Koi, po W8, H1 K4 i H6; kapsuła osobno, niżej.
- **Kapsuła, mieszkanie Seki** (0063, 0099, `kapsula.md`): przyjęta przez użytkownika 23.12, po klinice i Koi. 4 PR-y po PR 3 z `pokoje.md`; zachowanie przyjęte w całości, gotowe do budowy.
- **Kolizje:** cicha trasa i uraza zmieniają ten sam panel mapy (także 0107 E4e), „Poprzednio” i uraza ten sam typ komunikatu; robić po kolei.

## Odchudzanie miasta (24.12, ADR-0079 E3b)
Plan `docs/plany/odchudzanie-miasta.md`, obok „Pełnej mocy”: 0a pomiar z rozbiciem reszty i ciepłem → 1 sprężyny → 2 cień tylko w kwadracie mapy (z 0c kadry z modelami) → 3 strumień kafli → 4 drony, auta, meble → 5 bufor geometrii do 70 m → pomiar telefonu → rezerwa 6–9.
