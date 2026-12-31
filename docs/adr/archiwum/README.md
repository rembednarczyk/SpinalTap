# Archiwum wdrożonych ADR-ów

To archiwum wdrożonych decyzji: ADR-y, których etapy są zakończone w `main` (decyzja użytkownika 18.12: „Te wdrożone archiwizujemy żeby nie zjadały tokenów”). Czytaj je tylko wtedy, gdy zadanie dotyczy wdrożonej funkcji; zwykłe szukanie: `grep -r … docs/adr --exclude-dir=archiwum`. Numery ADR-ów się nie zmieniają, a `pnpm adr <numer>` znajduje też pliki stąd.

Od 22.12 leżą tu też ADR-y połączone z innym (reszta jest w ADR-ze docelowym) i zamknięte bez budowy; mówi o tym ich Status i sekcja „Zamknięcie”.

Data: pierwsza data w treści ADR-u (bez niej: najpóźniej 15.11, import repozytorium w #583). Wdrożenie: PR-y, których commity w `main` podają numer ADR-u (pierwsze trzy i ostatni).

| ADR | Tytuł | Data | Wdrożony |
|---|---|---|---|
| [0003](0003-kontur-npr-inverted-hull.md) | Kontur NPR: inverted-hull na postaciach | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0004](0004-webgl2-baseline.md) | Cel renderowania: WebGL2, WebGPU później | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0005](0005-automat-questow-reczny.md) | Questy i dialogi bez XState | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0006](0006-assety-proceduralne-w-m0.md) | Assety proceduralne w M0, glTF od M1 | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0007](0007-budzety-wydajnosci.md) | Budżety wydajności M0 | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0008](0008-kolizje-deterministyczne-havok-odlozony.md) | Kolizje w `sim`, Havok odłożony | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0009](0009-audio-syntezowane.md) | Audio syntezowane w WebAudio | do 15.11 | #740 |
| [0010](0010-petla-m1-kontrakty-cyberware.md) | Pętla M1: kontrakty, klinika, zdolność aktywna | do 15.11 | #1165 |
| [0011](0011-frakcje-i-reputacja-m2.md) | Frakcje i reputacja (M2) | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0012](0012-watek-glowny-akt-1.md) | Wątek główny, akt I: wspomnienia, wybory, zakończenia | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0013](0013-audio-scena-muzyka-miks.md) | Scena audio: muzyka warstwowa, ambient pozycyjny, miks | do 15.11 | #740, #1179, #1719 |
| [0014](0014-world-streaming-chunki.md) | World streaming: chunki z histerezą, drugi dystrykt | do 15.11 | #1328, #1332, #1334 |
| [0015](0015-ekwipunek-uzbrojenie-loot.md) | Ekwipunek, uzbrojenie i łupy | do 15.11 | #735, #960 |
| [0016](0016-postawa-rozrzut-strefy-trafien.md) | Postawa, rozrzut broni, strefy trafień, przerywanie rozmowy | do 15.11 | #632, #633 |
| [0017](0017-zegar-doby-harmonogramy-npc.md) | Zegar doby i harmonogramy NPC (M2) | do 15.11 | #682 |
| [0018](0018-zlecenia-na-targu-i-balans.md) | Zlecenia na targu i balans (M4) | do 15.11 | #628, #632, #633 |
| [0019](0019-celowanie-ads-i-bron-biala.md) | Celowanie przez przyrządy (ADS) i broń biała | do 15.11 | #1305 |
| [0020](0020-poziomy-schody-windy-mosty.md) | Poziomy: schody, windy, mosty | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0021](0021-skok-upadki-drabiny-nawigacja.md) | Skok, upadki, drabiny i nawigacja NPC między poziomami | do 15.11 | #784, #955, #1284, #1790 |
| [0022](0022-budynki-z-zestawu-cc0.md) | Budynki i pojazdy z zestawu CC0 (city kit) | do 15.11 | #861, #1338 |
| [0023](0023-watek-glowny-akt-2.md) | Wątek główny, akt II „Lustro”: Ren, archiwum Kagami, trzy zakończenia | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0024](0024-doki-zlecenia-snajper-ochrona.md) | Doki Tessen: eskorta, infiltracja, włamanie, snajper i ochrona korporacji | do 15.11 | #628, #632, #633, #736 |
| [0025](0025-omijanie-przeszkod-na-poziomie.md) | Omijanie przeszkód na jednym poziomie, wykrywanie utknięcia, kierunek spawnu załóg | do 15.11 | #1301 |
| [0026](0026-zycie-ulicy-kanalowej-targu-i-zaulkow.md) | Życie ulicy: Kanałowa, stragany targu, myjnia i zaułki Shinsekai | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0027](0027-dressing-chunkow-i-dalekie-miasto.md) | Dressing wszystkich chunków, skórki gołych brył i dalekie miasto | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0028](0028-swiadkowie-heat-quickhacki-zlecenia.md) | Świadkowie, heat, quickhacki i warstwa zleceń (fala 1 z researchu) | do 15.11 | #1212 |
| [0029](0029-fala-1-symulacja-swiadkowie-heat-quickhacki.md) | Fala 1 w symulacji: ostatnia znana pozycja, tłum i świadkowie, heat, skaner i quickhacki, kamery, warstwa zlecenia | do 15.11 | #674, #729, #1370, #1709 |
| [0030](0030-wizualia-fali-1.md) | Wizualia fali 1: paleta dystryktów, szyldy i holoreklamy, post-process zdarzeń, skaner | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0032](0032-fala-2-kontrakty.md) | Kontrakty fali 2: metro, radio, przebrania, cyberware, warianty zleceń, spotkania | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0033](0033-fala-2-cialo-zryw-pojemnosc-buffy-przebrania.md) | Fala 2 w symulacji (sim A): zryw, odbijanie pocisków, pojemność cyberware, buffy, przebrania | do 15.11 | #683, #1301, #1812 |
| [0034](0034-metro-warianty-haki-spotkania.md) | Metro, warianty zleceń, haki obserwacyjne i spotkania uliczne (sim B fali 2) | do 15.11 | #1349, #1359 |
| [0035](0035-hud-fali-2.md) | App i UI fali 2 | do 15.11 | #587, #949 |
| [0036](0036-engine-fali-2.md) | Engine fali 2: wagon metra, radio, zryw i odbicie, przebrania na modelach, progi mokrego asfaltu | do 15.11 | #605, #1010, #1249, #1692 |
| [0037](0037-fala-3-wnetrza-dialog-rutyny.md) | Fala 3 z uwag gracza: wnętrza i drzwi, start w klinice, dialog na kole, rutyny NPC | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0038](0038-wnetrza-drzwi-start-w-klinice.md) | Wnętrza kliniki i Neon Koi, drzwi automatyczne, start w klinice | do 15.11 | #614, #619, #628 … #1763 (7 PR-ów) |
| [0039](0039-dialog-na-kole.md) | Dialog na kole | do 15.11 | #1102 |
| [0040](0040-rutyny-aktywnosci-przechodnie.md) | Rutyny i aktywności postaci, miejsca aktywności, przechodnie tła | do 15.11 | #711, #712, #713 … #1524 (14 PR-ów) |
| [0041](0041-chodniki-i-mieszkancy-miasta.md) | Chodniki z krawężnikiem i mieszkańcy miasta | do 15.11 | #818, #954, #1793, #1807 |
| [0042](0042-lublin-z-danych-mapowych.md) | Lublin z danych mapowych: OSM i teren zamiast ręcznych dystryktów | do 15.11 | #955, #1186 |
| [0043](0043-pryzmaty-i-teren-w-symulacji.md) | Pryzmaty wypukłe i teren w symulacji | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0044](0044-renderer-miasta-z-danych-mapowych.md) | Renderer miasta z danych mapowych: fasady NPR, teren, nawierzchnie, LOD i podgląd | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0045](0045-gra-w-lublinie.md) | Gra w Lublinie: świat gry na dwudziestu chunkach Lublina | do 15.11 | #623, #625, #955 … #1427 (5 PR-ów) |
| [0047](0047-meble-uliczne-lublina.md) | Meble uliczne Lublina 2077: dane z planu, modele NPR, instancje cienkie, bloki LOD i halo latarń | do 15.11 | #822, #823, #830 … #1692 (5 PR-ów) |
| [0048](0048-stare-miasto-bramy-kladka-patrole-trasa.md) | Stare Miasto: przejścia w bramach, kryta kładka, szyldy na wysięgnikach, patrole Hebi i Trasa Podziemna | do 15.11 | #744, #955 |
| [0049](0049-kamera-i-pole-widzenia.md) | Kamera i pole widzenia: 80° w poziomie na każdym ekranie, TPP 2,2 m nisko nad ramieniem | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0050](0050-zywe-ulice-meble-tlum-ruch.md) | Żywe ulice Lublina: meble uliczne w grze, gęstszy tłum, ruch uliczny i zaparkowane auta | do 15.11 | #882, #956, #1165 … #1811 (7 PR-ów) |
| [0051](0051-pionowy-lublin-2077.md) | Pionowy Lublin 2077: nadbudowy, warstwa nad ulicą, megabudowle i atmosfera kanionu | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0052](0052-oznakowanie-poziome.md) | Oznakowanie poziome Lublina 2077: z danych mapy, w neonowej farbie, jezdnia na wierzchu | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0053](0053-pomosty-mostow.md) | Pomosty mostów: jezdnia i ścieżki na moście od przyczółka do przyczółka | do 15.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0055](0055-skrety-pasow.md) | Skręty pasów na skrzyżowaniach: pas łączy się z pasem innej ulicy | do 15.11 | #1245 |
| [0058](0058-zywe-miasto-assety-cc0.md) | Żywe miasto: rekwizyty, pojazdy i szyldy z paczek CC0 | 31.10 | #822, #827, #830 … #1891 (20 PR-ów) |
| [0059](0059-rozwoj-postaci-i-skalowanie.md) | Rozwój postaci (poziomy, atrybuty, drzewka) i skalowanie łupów, wrogów i kontraktów | do 15.11 | #624, #626, #632 … #696 (5 PR-ów) |
| [0061](0061-wejscie-do-lokalu.md) | Wnętrza jako obszary i zdarzenie wejścia do lokalu | do 15.11 | #614, #619, #628 … #785 (6 PR-ów) |
| [0064](0064-wiecej-danych-z-osm.md) | Więcej danych z OSM i bryły LOD2 z geoportalu | 31.10 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0065](0065-obezwladnienie.md) | Obezwładnienie bez zabijania, ogłuszenie i ukrywanie ciał | 7.11 | #757, #957, #1458, #1823 |
| [0066](0066-poziom-trudnosci.md) | Poziom trudności z presetami i wspomaganiem | 1.11 | #1772, #1780, #1792 |
| [0067](0067-megabloki-wokol-miasta.md) | Megabloki osaczające Lublin (panorama, wariant B) | 1.11 | #592, #1692, #1795 |
| [0069](0069-skradanie.md) | Skradanie: jeden model wzroku, kucanie i słuch dla wszystkich wrogów | 4.11 | #733, #1307 |
| [0070](0070-reputacja-miasta.md) | Reputacja w mieście: progi reakcji, kara u sprzedawców, gangerzy i bilans zleceń | 5.11 | #261, #263, #267 … #1944 (16 PR-ów) |
| [0071](0071-metro-stacje.md) | Metro: stacje w stylu warszawskim i mapa linii jako nakładka | 5.11 | #1019, #1184, #1255 … #1692 (5 PR-ów) |
| [0072](0072-celowanie-telefon-i-pad.md) | Celowanie na telefonie i padzie: wspomaganie i strzał z celowaniem jednym kciukiem | 6.11 | #1792 |
| [0073](0073-ikony-przedmiotow-i-wyglad-ubran.md) | Ikony przedmiotów i wygląd ubrań | 6.11 | przed importem repozytorium (#583), bez PR-ów z numerem ADR-u |
| [0074](0074-alchemia-wedlug-planu-inwestora.md) | Przebudowa Alchemii według planu inwestora | 6.11 | #758, #761, #767 … #1809 (26 PR-ów) |
| [0077](0077-pokrycie-mapy-z-danych.md) | Pokrycie mapy z danych, nie z ręcznych poprawek | 11.11 | #573, #736, #981 … #1809 (6 PR-ów) |
| [0078](0078-operacje-na-wielokatach-clipper2.md) | Operacje na wielokątach w imporcie mapy na Clipper2 | 12.11 | #652, #1094, #1826 |
| [0080](0080-przekroj-ulicy.md) | Jeden przekrój ulicy, pasy ruchu z przekroju i jedna kontrola przejścia | 13.11 | #588, #595, #623 … #1090 (9 PR-ów) |
| [0081](0081-mieszkancy-plan-dnia-wiedza-okno.md) | Mieszkańcy: tożsamość, plan dnia, wiedza i scena jako okno | 13.11 | bez budowy |
| [0082](0082-tessen-w3-wycinek-dwie-drogi.md) | Sektor W-3, hale montowni dronów Tessen: pionowy wycinek „Dwie drogi” | 15.11 | #592, #602, #610 … #1742 (33 PR-ów) |
| [0083](0083-testy-miasta-bez-wyscigu-z-limitem.md) | Testy całego miasta bez wyścigu z limitem czasu | 15.11 | #583, #585, #590 … #1830 (41 PR-ów) |
| [0085](0085-jedna-skala-interfejsu.md) | Jedna skala interfejsu i strefy ekranu | 15.11 | #587, #607, #611 |
| [0088](0088-zloty-grunt-na-podlodze-testowej.md) | Złoty hash gruntu na stałej podłodze testowej | 16.11 | #640 |
| [0090](0090-nogi-z-klipow-mixamo.md) | Nogi z klipów Mixamo (chód, bieg i kucanie we wszystkie strony) | 17.11 | #706, #707, #709 … #1777 (21 PR-ów) |
| [0091](0091-zycie-miasta-miedzy-zleceniami.md) | Życie miasta między zleceniami: terytoria gangów i przestępstwa w toku | 18.11 | #741, #742, #743 … #1801 (18 PR-ów) |
| [0092](0092-warstwy-detalu-tekstur.md) | Warstwy detalu z tekstur Poly Haven na powierzchniach miasta | 19.11 | #759, #760, #762 … #830 (6 PR-ów) |
| [0093](0093-alchemia-galeria-wokol-atrium.md) | Alchemia jako galeria wokół atrium (plansza 1:1) | 19.11 | #784, #785, #786 … #1692 (14 PR-ów) |
| [0095](0095-watek-glowny-akt-3.md) | Wątek główny, akt III „Źródło”: Zamek, Kaplica Trójcy, trzy zakończenia, epilog | 20.11 | #831, #832 |
| [0096](0096-modele-ccby-generator.md) | Nieużyte modele CC-BY w mieście z deterministycznym generatorem | 20.11 | #835, #836, #839 … #1692 (28 PR-ów) |
| [0097](0097-prowadzenie-aut.md) | Prowadzenie aut: fizyka w stylu sim-racingu w deterministycznej symulacji | 20.11 | #837, #844, #845 … #1887 (36 PR-ów) |
| [0098](0098-karty-pomieszczen-blender.md) | Karta pomieszczenia i detal wnętrz z Blendera | 22.11 | #891, #892, #893 … #1692 (20 PR-ów) |
| [0100](0100-minimapa-kondygnacje-poi.md) | Minimapa z kondygnacjami, sprzedawcami i lokalami | 23.11 | #949, #951 |
| [0102](0102-karty-lokacji-scenariusze.md) | Karty wszystkich lokacji i scenariusze lokacji fabularnych | 23.11 | #948, #950, #952 … #1692 (22 PR-ów) |
| [0103](0103-linie-nieciaglosci-terenu.md) | Linie nieciągłości w siatce terenu | 26.11 | #1048, #1050, #1051 |
| [0105](0105-pasy-ruchu-z-osm.md) | Liczba pasów ulicy jednokierunkowej z OSM, nie z szerokości | 26.11 | #1080, #1081, #1096, #1692 |
| [0108](0108-zadania-poboczne.md) | Zadania poboczne (etap 0: wspólna technika) | 28.11 | #1106, #1113, #1118 … #1692 (10 PR-ów) |
| [0109](0109-shardy-wedlug-czasow.md) | Shardy testów jednostkowych według czasów plików | 28.11 | #1109, #1234, #1577, #1588 |
| [0112](0112-pogoda.md) | Pogoda: krzywe pogody z zegara gry, klimat Lublina z deszczem ok. 25–30% czasu | 29.11 | #1180, #1190, #1191 … #1797 (15 PR-ów) |
| [0113](0113-ucieczka-po-mapie-bezpieczenstwa.md) | Ucieczka przechodniów po mapie bezpieczeństwa zamiast stosu sond | 2.12 | #1264, #1265, #1268 … #1293 (10 PR-ów) |
| [0115](0115-sceneria-i-id-per-kafel.md) | Sceneria, teren i identyfikatory per kafel (ADR-0114 E1c i E2) | 4.12 | #1341, #1342, #1343 … #1949 (89 PR-ów) |
| [0117](0117-generator-scen-metra.md) | Generator scen w metrze: scenki jako storylety wybierane regułami do faktów przejazdu | 5.12 | #1411, #1416 |
| [0118](0118-potracenia-pieszych.md) | Potrącenia pieszych: klasa toru, rzut, ryzyko śmierci z ziarna i ragdoll po torze z symulacji | 5.12 | #1427, #1437, #1461 |
| [0119](0119-smierc-postaci-i-ciala.md) | Śmierć postaci i ciała: zwłoki w symulacji po każdej śmierci, pula z wypieraniem najstarszych, łup na ciele, pojemniki, wyjątki i odrodzenie | 6.12 | #1458, #1460, #1461 … #1815 (19 PR-ów) |
| [0120](0120-kontakt-nadwozia-z-gruntem.md) | Kontakt nadwozia auta z gruntem: maksimum pola w prostokącie, para źle uwarunkowana, limit korekcji i miękki kontakt | 12.12 | #1648, #1649, #1652 … #1754 (18 PR-ów) |
| [0122](0122-procedury-zamiast-tokenow.md) | Procedury zamiast tokenów: pomiary, mutacje, dowód i obsługa PR-ów jako narzędzia | 12.12 | #1670, #1671, #1672 … #1819 (24 PR-ów) |
| [0123](0123-grafika-pbr.md) | Grafika realistyczna (PBR) jako drugi styl obok NPR | 12.12 | bez budowy, sam szkic (#1683) |
| [0124](0124-dialog-kwestiami.md) | Dialog kwestiami: odpowiedź postaci podawana kwestia po kwestii, z czasem mówienia i pomijaniem z glitchem | 13.12 | #1736, #1750, #1992 |
| [0125](0125-walka-wrecz-z-klipow-mixamo.md) | Walka wręcz z klipów Mixamo (pięści na slocie 3) | 16.12 | #1768, #1778, #1781 … #2066 (10 PR-ów) |
| [0126](0126-przewrotka-unik.md) | Przewrotka jako unik (kucnięcie w biegu) | 17.12 | #1775, #1777 |
| [0127](0127-drabina-wyjscie-gora-zeskok.md) | Drabina, wyjście górą i zeskok z klipów Mixamo | 17.12 | #1779, #1784, #1790 |
| [0128](0128-skrzynie-i-czynnosci-targu.md) | Noszenie skrzyń i czynności targu z klipów Mixamo | 17.12 | #1807, #1821 |
| [0129](0129-oslona-w-obrazie.md) | Osłona (wejście, krok wzdłuż, wyjście) z klipów Mixamo | 17.12 | #1806, #1817, #1823 … #1840 (7 PR-ów) |
| [0130](0130-zderzenie-uszkadza-oba-auta.md) | Zderzenie uszkadza oba auta: tabela mas, podział energii, wraki ruchu i zaparkowanych, czyny | 18.12 | #1861, #1887, #1909 … #1944 (11 PR-ów) |
| [0134](0134-swiatla-aut.md) | Światła aut: reflektory z czujnikiem zmierzchu, stop, cofanie i kierunkowskazy | 19.12 | #1890, #1894, #1923 … #1983 (11 PR-ów) |
