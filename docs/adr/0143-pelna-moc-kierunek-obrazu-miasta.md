# ADR-0143: „Pełna moc”, kierunek obrazu miasta

Status: Przyjęte do wdrożenia (22.12). Użytkownik: „Tak, przyjmuję Pełną moc, przygotuj próbę tych trzech zmian”, a potem: „Chcę, aby od razu wdrażać ten styl jak na wypracowanej pracy - bez megabudowli tessenu - zostajemy z naszymi megabudowlami”. Każdy etap wchodzi do gry po niezależnej ocenie obrazu i kodu, bez osobnego pytania; użytkownik dostaje zrzuty przed i po. Właściciel: Rendering / NPR (`packages/engine/src/{npr,renderer}`). Dotyczy ADR-0045 (dalekie miasto w `skyline.ts`), ADR-0142 (cieniowanie postaci), ADR-0132 (styl postaci).

## Kontekst
- Użytkownik porównał cztery wizje ulicy przed kliniką (Polichromia, Plakat, Linoskoczkowie, Pełna moc): https://claude.ai/artifact/Qab4DJbs9AveSBA3jX7AAG. Źródła i oceny: gałąź `proby/generator-22-12`, katalog `proby/wizja` (`DZIS.md`, `src/variants/pelna-moc/OCENA.md`).
- „Pełna moc” to klimat dzisiejszej gry bez ograniczeń technicznych: śliwkowa noc, czarna kreska, neony i lampiony, prawdziwe kamienice.
- W dzisiejszym obrazie najbardziej przeszkadzają: okna jak naklejki, kreska jednej grubości znikająca po 70 m i dalekie wieże jako szum kropek z równo uciętą podstawą.

## Wzorzec
- **Interior mapping** (van Dongen, 2008): pokój za szybą liczony w shaderze z kierunku patrzenia, bez geometrii. Różnica: ściany i sylwetki są płaskimi plamami w dwóch tonach, bez zdjęć wnętrz.
- **Kreska o zmiennej grubości** (praktyka tuszu w komiksie): bliżej grubsza, dalej cieńsza i w barwie powietrza. Różnica: ten sam przebieg krawędzi co dziś, bez osobnych brył.
- **Perspektywa powietrzna:** dalekie plany jaśnieją i tracą kontrast ku podstawie. Różnica: mgła jest warstwą przy ziemi, więc szczyty wież zostają ostre.

## Decyzja
1. **Trzy zmiany w etapie P1**, każda osobno i razem włączana parametrem startu `?look=kreska,okna,wieze` (`?look=full` włącza wszystkie). Bez parametru obraz jest identyczny z dzisiejszym co do piksela.
   - **Kreska** (`npr/line-art.ts`): grubość zależy od odległości i wolnego szumu przypiętego do świata, tusz w oddali miesza się z barwą mgły zamiast znikać do 70 m, rysunek po jednej stronie krawędzi.
   - **Pokoje za oknami** (`facadeGlass` w `npr/toon-city.ts`): ściany, sufit, lampa i czasem sylwetka albo zasłona, osobno dla mieszkań i sklepów; ościeże daje cień. W oddali dzisiejszy średni kolor, bez skoku przy przejściu.
   - **Wieże** (`TOWER_FRAGMENT` w `renderer/mapcity/skyline.ts`): twarda połowa w świetle księżyca i połowa w cieniu, okna w skupiskach, podstawa we mgle.
2. **Rdzeń klimatu zostaje:** twarde koła światła lamp, własne kolory kamienic, czytelne szyldy.
   **Styl jest mroczniejszy niż wizja i niż dzisiejsza gra** (użytkownik, 22.12: „wydaje mi się, że przydałoby się umrocznić styl”). Zasady mroku:
   - Nocą 55 do 65% obrazu to cień (jasność poniżej 0,12), 8 do 12% to neon i lampy. Dziś cień to 27 do 66%, w wizji 18 do 38%. W P1 udział cieni nie spada poniżej dzisiejszego.
   - Światło tworzy wyspy: ulica i partery czytelne przy lampach i witrynach, wyższe piętra, dachy i niebo prawie czarne. Między wyspami kolory są przygaszone i chłodne, neon zachowuje pełną barwę.
   - Mniej zapalonych okien w mieszkaniach, część zasłonięta, zabita deskami albo z migającą lampą.
   - Ślady zużycia na elewacjach: sadza nad oknami, zacieki pod gzymsem, odpadający tynk, rdza, łaty z blachy i kabli.
   - Rozgrywka zostaje czytelna: Seki, przeciwnicy, policja, drzwi i przejścia odcinają się od tła konturem światła (rim) także w najciemniejszym miejscu. Sprawdzany jest kontrast sylwetki z 5, 15 i 30 m.
   - Dzień: pochmurny, przygaszony, z ciężkim cieniem w bramach; nie robimy z niego nocy.
3. **Nowe przebiegi obrazu są dozwolone (użytkownik, 24.12), każdy z pomiarem i lżejszą wersją na telefon.** Do 24.12 obowiązywał zakaz i to on trzymał farbę, barwną mgłę i światło neonów z wizji poza planem. P1 i P1b powstały jeszcze bez nowych przebiegów. Bez zmian w `core`, `sim`, zapisie i złotym haszu.

## Etapy
| Etap | Zakres | Rozmiar | Zależy od |
|---|---|---|---|
| P1 | trzy zmiany za `?look=`, zrzuty przed i po dla użytkownika | M | nic |
| P1b | **mrok**: paleta i światło dzielnic (`npr/district-palette.ts`, `npr/lighting.ts`), udział zapalonych okien, kontur światła postaci; zrzuty nocą i w dzień w czterech dzielnicach, pomiar cieni i kontrastu sylwetek. Scalony w #2089 (25.12) za `?look=mrok`; domyślny dopiero, gdy P1d-2 odda ścianom barwę ze szkicu (decyzja użytkownika) | M | P1 |
| P2 | włączenie P1 i P1b dla gracza po niezależnej ocenie, nowe migawki NPR, usunięcie starej ścieżki i parametru | M | P1, P1b |
| P1c | **mokra ulica** (razem z jedenastoma brakami światła na bruku i w mgle z P1d-2b), za `?look=mokro` i w `?look=full`: bruk i jezdnia odbijają witryny, szyldy i lampiony, na wierzchu leżą koła światła latarń. Wybrana droga: własny marsz w przestrzeni ekranu po głębi kreski na `high` i `medium`; na telefonie grunt sam liczy odbicia 16 szyb i smugi świateł. Obraz przyjęty 27.12; stan i braki, które zostały, niżej | M | P1; pomiar na telefonie |
| P1d | **farba, kolor, światło neonów i barwna mgła** według [karty wizji](../plany/karta-wizji.md): (1) filtr farby i krzywa koloru, (2) siatka barwnego światła z szyldów, lampionów i witryn na ścianach, bruku i w mgle; obejmuje P5. Zrobione: (1) w #2106 i z (2) ściany (porcja a) oraz bruk i mgła (porcja b, P1d-2b); postacie (porcja c, P1d-2c) są za osobnym przełącznikiem, wyłączone | L | P1b; przed P1c |
| P1d-2b | **światło neonów na bruku i w barwnej mgle**, za `?look=neony` i w `?look=full`. Decyzja użytkownika 27.12: „domknąć światło na bruku w obecnej wersji i scalić je za ?look=full, a braki poprawić razem z mokrą ulicą”. Trzecia ocena obrazu: bruk 6, mgła 7, głębia 7, postacie 9, ruch 8, dzień 9, zgodność z wizją 6. Dziesięć braków z tej oceny i jedenasty ze sprawdzenia kodu przechodzi do P1c; stan i lista z liczbami docelowymi niżej | M | P1d (2), porcja a |
| P1d-2c | **światło neonów na postaciach**, za `?look=neony,postacie`, domyślnie wyłączone i poza `?look=full`: włączenie rozstrzyga użytkownik po arkuszu. Krawędź sylwetki bierze barwę najmocniejszego szyldu obok, a skóra, twarz i jasna tkanina zostają swoje. Obraz przyjęty 28.12; stan niżej | S | P1d (2), porcje a i b |
| P3 | **elewacje 2077**: kamienice i bloki dostają nowe wersje elewacji (okna z ościeżem, balkony, gzymsy, attyki, sieć stiukowa, portale, nadbudowy). Szkice przyjęte przez użytkownika 22.12. Najpierw Krakowskie przy klinice, potem dzielnica po dzielnicy | L | projekt z pomiarem kosztu; nie czeka na P2 |
| P3a-3 | **ściany centrum**, za `?look=elewacje` (też `?look=full,elewacje`): tynk malowany pędzlem, ślady wieku z jednej liczby na dom, wypukła sieć w polach między oknami, bonie i cokół z bloków, wstawki elektroniczne. Porcja a: 14 domów Krakowskiego, obraz przyjęty 28.12, stan niżej. Dalej: b (ściany nadbudów), c (kartusz i detal sztuk), w (mniej zadbane dzielnice) | L | P3a-2 |
| P4 | karp nad Neon Koi i patronka na klinice (z Polichromii), jako modele, oraz **akwarium z neonowymi karpiami w całej witrynie Neon Koi** (z kodu wizji). Szyld NEON KOI wyżej, nad oknami, dopasowany do karpia (użytkownik, 28.12). Przed oceną wzorcowego fragmentu (użytkownik, 28.12). Karp: rzeźba z blachy i neonu, z której co jakiś czas wypływa nad deptak hologramowa ryba (użytkownik, 28.12) | M | P3a-3 na tych dwóch budynkach |
| P5 | światło neonów na ścianach i bruku (dziś najwyżej 8 lamp, `MAX_POINT_LIGHTS`): najpierw próba na jednym fragmencie miasta | L | P2, osobny plan z pomiarem pamięci |
| P3b-3 | **lampiony nad deptakiem**: stałe wachlarze kabli z wizji między rzędami kurtyn, lampion z ramką, czapką i jasnym środkiem; stan niżej, przy P3b | M | P3b-2 |
| P3g | **drzewa i mała architektura**: korony z gałęzi i kęp liści zamiast gładkiej bryły, ławki, latarnie i bruk z detalem jak w wizji | M | P3a |
| P3h | **widok z góry**: dachy Starego Miasta i bliskie wieżowce z detalem, bez nowych megabudowli | L | P1, P3c |

**Wzorcowy fragment (użytkownik, 24.12).** Ulica od kliniki do Neon Koi ma dojść do 8/10 w każdej cesze obok wizji, zanim styl pójdzie na resztę miasta. Kolejność: P1b → P3b-2 i P1d-1 (farba) → P1c (mokra ulica) i P1d-2 (światło, mgła) → P3a-3 (zużycie, zdobienia) → P4 (karp, patronka, akwarium) → ocena fragmentu → włączenie dla gracza (P2) → Brama Krakowska → reszta miasta.
- Każde zlecenie bierze liczby z [karty wizji](../plany/karta-wizji.md). Opis słowami zgubił wnęki okien nadbudów i gęstość kurtyn, choć kod wizji je miał.
- Oceniający porównuje grę z wizją w tym samym kadrze i wypisuje różnice. Każda jest naprawiana albo wraca do użytkownika; „lepiej niż przedtem” nie wystarcza.
- Po trzech rundach poprawek użytkownik dostaje kadr obok wizji z listą różnic i decyduje, co jeszcze warto.
- Zostaje z dzisiejszej gry: strumień miasta, dzień i noc, pogoda, wnętrza, pokoje za oknami fasad, bryły fasad i nadbudów, kreska, mrok, twarde koła światła lamp, kolory dzielnic, megabudowle, poświata niewypalająca szyldów. Wymieniamy: płaskie okna nadbudów, przerzedzone kurtyny, korekcję koloru, jednolitą mgłę, statyczną sondę odbić (zostaje jako zapas) i limit 8 lamp dla neonów.

**Bramka zgodności z wizją (22.12).** Użytkownik zapytał, czy gra będzie wyglądała jak wizja. Porównanie wizji, gry i próby P1 z tych samych kamer pokazało, że P1 zmienia mało, a plan nie obejmował mokrego bruku, drzew ani widoku na dachy; stąd P1c, P3g i P3h (propozycja orkiestratora).
- Po każdym etapie powstaje ten sam arkusz: wizja, gra przed, gra po, z kamer `zdobienia`, `prog`, `dachy` i `mega`. Dostaje go użytkownik.
- Niezależna osoba ocenia w skali 0 do 10: detal elewacji, mokrą ulicę, światło i mrok, kreskę i fakturę farby, zieleń, plan daleki. Każda cecha poniżej 7 dostaje zadanie albo zapisany powód odstępstwa.
- **Płaskość (pytanie użytkownika, 22.12):** „czy wtedy to zachowa klimat tego co było na wizji czy może go spłaszczyć?”. Wizja stoi na tych samych obrysach i wysokościach z mapy gry (`proby/wizja/extract.mjs`), więc same obrysy jej nie spłaszczają. Spłaszczyć mogą: mały relief elewacji, gładkie nadbudowy do czasu P3b, zabytki bez nowych brył (147 budynków, głównie Stare Miasto) i uproszczenia na telefonie. Arkusz dostaje siódmą cechę, głębię i sylwetkę, z progiem 7; nadbudowy 9 domów przy klinice wchodzą zaraz po P3a-2, a nie po całym P3a.
- **Zabytki (użytkownik, 22.12):** „Tak, zgadzam się na warstwę 2077 na zabytkach”. Zasady w „Warstwa 2077 na zabytkach”.
- Miasto przy klinice nie jest uznane za gotowe, dopóki każda cecha nie ma co najmniej 7. Świadome odstępstwa: mroczniej niż w wizji, dzisiejsze megabudowle, prawdziwe obrysy i zabytki.

**Elewacje 2077 (P3), zasady:**
- Elewacje niosą mrok z punktu 2 decyzji: ślady zużycia i ciemne piętra należą do każdej rodziny.
- Budynek zostaje na swoim miejscu, z prawdziwym obrysem i wysokością. Zmienia się to, co widać na ścianach i dachu.
- Wersję wybiera ziarno budynku i cechy z danych mapy (epoka, wysokość, funkcja, dzielnica), więc jest stała między uruchomieniami. Najważniejsze budynki fabuły dostają projekt własny.
- Zabytki i budowle z przepisów (`mapcity/landmarks`) zachowują prawdziwy wygląd; dostają kreskę, okna, światło i zdejmowalną warstwę 2077 (niżej).
- Kolizje, drzwi, szyldy, osłony i dojścia zostają bez zmian; elementy wystające wiszą nad głową gracza.

- Projekt z rodzinami, regułami i kosztem: [plany/elewacje-2077.md](../plany/elewacje-2077.md). Dziesięć rodzin: Grzebień, Wielki porządek, Koronka, Kapsuła, Fala (Krakowskie), Sieć, Ganek (Stare Miasto), Płyta (bloki), Dom, Hala; własne projekty kliniki, Neon Koi, Ramen, Kusuri, Pachinko i Hotelu Vanilla.
- Etap P3a (14 budynków przy klinice) dzieli się na trzy PR-y: P3a-1 ściana i parter (zrobione 22.12, #2031, za `?look=elewacje`), P3a-2 dach i budynki fabuły, P3a-3 malunek i ślady zużycia (po P1). Dalej: P3b reszta Krakowskiego i nadbudowy, P3c Stare Miasto, P3d targ i Podzamcze, P3e zachód Krakowskiego i Plac Litewski, P3f Czechówka, Podwale, doki.
- **Stan P3a-2 i warunki przeniesione (24.12):** niezależna ocena obrazu daje sześć z ośmiu cech na progu 7 albo wyżej. Dwie poniżej progu nie są zaliczone i przechodzą dalej:
  - **P3a-3, zdobienia z wizji (25.12, pytanie użytkownika):** oprócz farby i zacieków etap obejmuje pola sieci lubelskiej między oknami i we fryzie portalu oraz kartusz z koziołkiem nad portalem kliniki; gdy kartusz nie mieści się w budżecie trójkątów komórki, idzie do P4. Ocena obrazu ma osobny punkt za zdobienia.
  - **P3a-3:** stiuk do tynku o 13:00 od 1,15 (dziś klinika 1,08, Pachinko 0,77, ocena kontrastu w dzień 6/10) oraz malunek i zużycie ścian. Tynk w słońcu jest za blisko bieli, więc potrzebny jest shader, który rozróżnia dzień i noc.
  - **P3a-3 i P3b:** spójność z wizją 6,5/10. Warunek zostaje otwarty, a elewacje do tego czasu za `?look=elewacje`.
  - **Po P3b:** czytelność koron z 50 m. Dziś wyraźny jest szczyt Fali, a szczyty Koi są częściowo za kurtynami neonów. Powtórzyć te same kadry.
  - **Koszt:** para z komina Ramen to do jednego wywołania rysowania więcej w promieniu 90 m, tylko z parametrem. Telefon ogranicza procesor (pomiar 24.12, ADR-0079), więc następne etapy frontów nie dokładają wywołań.
- **Stan P3b, krok 1 (24.12), nadbudowy na dziewięciu domach przy klinice, za `?look=elewacje`:** osiem typów (gołębnik, warsztat, arkada z oranżerią albo tarasem, kapsuły, Nawis, Jarzmo, Akwedukt, Wodociąg) w `mapcity/superstructure`, tabela domów w `assigned.ts`. Każdy dom ma jedno nazwane serce światła albo jest cichy, zwykłe okna nadbudów są ciemne. Poświata i reklamy idą do siatki szyldów komórki, bez nowych wywołań rysowania. Nośność sprawdza test z trójkątów brył (`test/superstructure-load.ts`).
  - Reszta miasta (tabela z generatora, wersja średnia na ok. 500 domach) to następny krok. Do tego czasu inne domy zostają przy `stackTiers`.
  - Karp P4 ma miejsce przed ciemnym środkowym łukiem Akweduktu, pod latarnią.
  - Nadbudowa stoi za koroną frontu z P3a-2 i nie przecina jej (`test/superstructure-crown.test.ts` czyta trójkąty obu). Kurtyny neonów przed tymi domami mają co drugi pręt i kończą się 2 m dalej od korony.
  - Z 50 m wzdłuż ulicy rozpoznaje się tylko 2-3 z 9 nadbudów, bo zasłaniają je drzewa, neony i sąsiednie domy. Szkło serc w dzień jest brązowe: odbicie nieba wymaga zmiany shadera, więc zostaje do P3a-3.
- Przed P3e potrzebne jest odchudzenie siatki gruntu: test miasta ma 32 830 wolnych wierzchołków z 2,5 mln. Limitu nie podnosimy.
- **Stan P1b (24.12), za `?look=mrok` i w `?look=full`:**
  - Nocą ulica zachowuje 0,78 światła nieba, piętra, dachy i niebo nad głową ok. 0,3. Pule lamp są jaśniejsze i nieco ciaśniejsze, witryny świecą na ścianę. Poświata jest 1,7 razy jaśniejsza tylko w wąskim pasie za dachami, chmury mają połowę dzisiejszej jasności, a pod horyzontem nie ma jasnego pasa. Pali się 0,6 dzisiejszych okien, co trzecie z nich jest zasłonięte, a 6% ma słabo gasnącą lampę.
  - Mokra ulica: kałuża bez lampy nie jest jaśniejsza niż bez mroku i ma barwę dzielnicy, a neony i lampy odbijają się w niej własnym kolorem.
  - Postać ma kontur w barwie dzielnicy, bez dodawania bieli. Z bliska jest to wąski brzeg, od 4 do 14 m świeci sam obrys rysowany kreską, tylko przed ciemnym tłem. Ubranie zostaje w swoim kolorze.
  - Światło trzymają zabytki (oświetlone z zewnątrz), drzwi i wnętrza. Drzwi i zabytki od 24 m mają też dzisiejszą, mocną kreskę, bo cienka kreska z P1 zabierała kontrast hełmowi Bramy i ościeżnicom. Przy miejscach pamięci i kultu żadna lampa nie miga i nie ma nowego neonu.
  - Dzień jest pochmurny: słabsze niebo i słońce, przygaszone kolory, ciemne szyby.
  - Cień poniżej 0,12 miał zajmować nocą 55–65% kadru. Mieszczą się Rynek, Kowalska i Cyrulicza, a przy klinice i na deptaku jest 51–53%, bo pół kadru to witryny. Ulica bloków i widoki z dachów są ciemniejsze (71–90%). Pomiary są w opisie PR.
  - **Próg światła (24.12):** zamiast progu 8–12% kadru obowiązuje wymóg widocznych wysp światła na każdej ulicy. Powód: wzór sam nie trzyma tego przedziału (mrok 1: 20,2 i 9,8%, mrok 2: 13,9 i 6,9%), a ulice bez neonów mają mało barwnych pikseli, choć lampa i plama pod nią są widoczne. W dziewięciu zmierzonych kadrach ulic światło zajmuje 1–17%. Najsłabsza wyspa jest na ulicy bloków, gdzie plama lampy na ziemi jest ledwo widoczna.
  - Bez zmian w liczbie wywołań rysowania, przebiegów, modeli i tekstur.
  - **Dla P2:** sprawdzić na telefonie i na niskiej jakości, i powtórzyć kadry z nadbudowami po P3b.
- **Stan P1d-1 (26.12), farba i kolor, za `?look=farba` albo `?look=full,farba`:** samo `full` farby nie włącza, dopóki użytkownik nie zdecyduje o niej po całej pełnej mocy (`decyzje.md`, 26.12).
  - Jeden nowy przebieg całego ekranu, pierwszy w łańcuchu, przed cieniem styku i kreską: filtr farby z wizji (8 wycinków, 6, 4 i 2 próbki na `high`, `medium` i `low`, promień 3,4 i 2,6 px razy skala obrazu) i kolor filmu z wizji. Kreska idzie po nim i zostaje ostra. Odbicia mokrej ulicy (P1c) wchodzą przed ten przebieg.
  - **Ściana ma malunek (orkiestrator, 25.12):** wzory z karty i z kodu próby (`gl.js`), związane ze światem, w shaderze elewacji. Kolor kamienicy ma plamy i fioletowe zacieki, a pociągnięcia pędzla widać i w kolorze, i na brzegach światła. Bez nich filtr nie miał czego scalić. Jedna tekstura 256² (0,35 MB) liczona przy starcie.
  - **Ściana w cieniu:** żadne światło nie ma tam brzegu, więc pociągnięcia liczą się w kolorze tym mocniej, im ciemniej. Cień szarego domu idzie w plamy śliwki, granatu i rdzy z wizji (siła 0,3), a dom odzyskuje część własnej barwy (0,4). Dno czerni 0,04 mają tylko ściany. Ziemia i to, co za sylwetkami, zostaje na 0,028.
  - **Dodatkowa runda (użytkownik, 26.12), pięć uwag z oceny obrazu:**
    - Dom ceglasty albo brązowy (czerwień nad zielenią w jego farbie od 1,03, w pełni od 1,09) ma jeden kolor, a te same plamy zmieniają na nim tylko jasność. Plamy śliwki i granatu robiły z niego rdzę i pleśń. Odcień cienia idzie za światłem ściany, nie za pociągnięciem.
    - Opaski okien, gzymsy i inne listwy (`trimMeta`) nie mają pociągnięć ani przesuniętych progów światła, mają 0,4 plam i 0,8 zacieków, a pędzel przechodzi po nich lekko. Jasny stiuk zostaje dla P3a-3.
    - Ściana bez okien (attyka, szczyt, przejście bramne, zabytek, bryła nadbudowy) ma ten sam kod elewacji co listwa, ale malunek jak każda ściana. Rozróżnia je miejsce nasionka w jego przedziale (`PLAIN_WALL`, 0,8 zamiast 0,5), którego nie czyta nic poza farbą.
    - Dachy mają miękkie plamy (30 m na kafel, w cieniu pełne, w świetle 0,4), a mgła przed dalekim domem niesie plamy jego farby.
    - Odcień śliwki słabnie od 60 do 160 m do 0,05, więc panorama zostaje w granacie mgły. Na `low` nie ma głębi ekranu, więc tam panorama zostaje w śliwce.
    - Plamy koloru gasną w promieniu 0,35 m wokół tablicy sklepu.
  - **Z daleka:** wzór, którego komórka ma mniej niż 6 pikseli, czyta się grubiej (przy 3 pikselach o 3 mipmapy). Inaczej z pociągnięć i zacieków zostawały na ścianie ciemne kropki.
  - **Dzień:** zacieki mają 0,6 siły nocnej, a plamy są 1,7 raza głębsze. Pas, na którym wiszą tablice szyldów, jest bez malunku.
  - Ziemia i rolety mają same lekkie pociągnięcia (do ±12%), dachy oprócz nich miękkie plamy. Bruk gaśnie między 1,8 a 0,5 piksela na kostkę, a dalej zostaje co ósmy rząd jako słaba przerywana fuga.
  - **Zostaje dla innych etapów:** drzwi, cokoły przy drzwiach i markizy są gładkie, bo mają własne materiały (P3a-3). Tam też idą sieć, ubytki do cegły, stiuk, bonie i portale. Plamy na mokrym bruku i smugi w kałużach robi P1c.
  - Znak w alfie sceny mówi, co farba omija: postacie z konturem, broń, nieruchomi ludzie z siatki mebli, napisy i neony, kable. Szyby z pokojami, dalekie wieże i fugi (płyty, granit, bruk, bonie) biorą ćwierć farby, więc rysunek leży na farbie. Rzeczy przezroczyste (para, dym, szyby aut) zostawiają znak tego, co za nimi. Skaner zdejmuje farbę.
  - Kreskę cieńszą od pędzla (gzyms, szpros, balustrada) filtr rozpoznaje po obu bokach i zostawia. Okruch tynku, który kończy się ze wszystkich stron, wchodzi w farbę (na `low` za mało próbek, by je odróżnić).
  - **Odstępstwa od karty wizji, każde z powodem:**
    - jasność cieni zostaje z P1b, a krzywa wizji działa od 0,03 światła liniowego w górę (o tym, jak ciemna jest ulica, decyduje mrok);
    - cień bliżej niż 60–160 m przechyla się ku śliwce ze światła otoczenia dzielnicy, zamiast stałej domieszki granatu, i nie zmienia przy tym jasności; zieleń i rdza w cieniu trzymają swój kolor;
    - najgłębsza czerń ma dno 0,028 poza ścianami, nie 0,03–0,04, bo wyższe obniżało kontrast ciemnej sylwetki na ciemnym tle;
    - światła trzymają barwę dzielnicy, bo pomarańczowe okno żółkło, a winieta gasi tylko światło;
    - próg krawędzi pędzla 660 zamiast 1800, a malunek ściany działa przez gammę filmu: wizja liczy w świetle liniowym, gra trzyma w scenie wartości ekranu;
    - malunek ściany oddaje średnią jasność, którą zabiera (mnożnik 1,088 nocą i 1,035 w dzień).
  - Ziarno filmu ma z farbą połowę siły. Winiety i kontrastu z `Grading` nie trzeba było wyłączać: ten krok nie obejmuje shaderów miasta, tylko zwykłe materiały Babylona, razem z krzywymi dzielnic.
  - Pomiary są w opisie PR.
  - **Dla P2:** osobno zmierzyć na telefonie malunek ściany i przebieg farby. Bez karty graficznej na `low` malunek kosztuje więcej niż farba z kolorem, więc gdy telefon nie wyrobi, najpierw ujmuje się malunek (`PAINTED` w `toon-material-factory.ts`), potem pędzel, a kolor zostaje.
- **Stan P1d-2, porcja a (26.12), światło neonów na ścianach, za `?look=neony` i w `?look=full`; obraz przyjęty 26.12.** Bruk, mgła i światło na postaciach idą w porcjach b i c, mokra ulica w P1c, malunek i zdobienia w P3a-3.
  - **Siatka światła** (`npr/neon-field.ts`): okno 256 × 40 × 256 m wokół oka, komórka 1 m na komputerze i 2 m na `low`. Komórka trzyma barwę i siłę światła, zasłoniętego przez domy. Okno przesuwa się blokami 16 m, a nowy blok wchodzi w całości i tam, gdzie światło na ścianie już wygasło (96–112 m od oka), więc przy marszu po płaskim nie ma skoku koloru. Dwa wyjątki: po starcie i po skoku o ponad 48 m ściany są bez światła neonów, aż policzy się całe okno (270–360 klatek na `high`, przy 60 kl./s ok. 5–6 s), a gdy ulica podniesie się albo opadnie o 8 m, całe okno liczy się od nowa i skrajne 8 m wysokości czyta do tego czasu stare wiersze.
  - **Wybór drogi: liczenie na bieżąco, nie kafle przy budowie mapy.** Kafle o tej samej gęstości to 160 MB na km² (20 MB na `low`), a zgaszony hologram, `elewacje` i warunek miejsc pamięci wymagałyby osobnych wersji. Na bieżąco to stałe 10,5 MB (1,3 MB na `low`) w pamięci i tyle samo na karcie. Liczenie bierze ok. 3 ms na klatkę (zmierzone najdłużej 10 ms) i tylko wtedy, gdy jest co liczyć.
  - **Źródła** (`mapcity/neon-sources.ts`) czyta się z tego, co jest narysowane: szyldy, rurki, pręty i lampiony z siatki szyldów komórki, witryny z elewacji, latarnie z listy poświat, szyldy i lampy gry z ich widoku. Nowy rodzaj szyldu świeci więc sam, a zgaszony gaśnie razem ze swoim światłem. Światła bez miejsca na ścianie (smugi, mgła, szkło, małe napisy, migające paski) nie liczą się.
  - **Ściana** (`npr/neon-look.ts`): jeden odczyt siatki na piksel, cztery stopnie światła z karty wizji. Ściana jest nocą w jednym ciemnym kolorze domu według tynku (granat, fiolet, bordo, jagoda, śliwka), światło ją rozjaśnia, a barwę zmienia dopiero przy samym szyldzie. Opaski okien i gzymsy są 1,4–1,45 raza jaśniejsze od ściany.
  - **Zabytki** ze światłem z P1b (`MONUMENT_MARK`) nie dostają ciemnego koloru domu: zostaje ich własna barwa i jasność z mroku, a światło szyldu może do nich dojść, najwyżej o 0,25 jasności ekranu (`neonMonument`).
  - **Zmiany razem ze światłem:** okna pięter nad wejściami są całe (układ okien biegnie dalej za drzwiami, parter bez zmian), poświata latarni jest słabsza (0,53 zamiast 0,85), światło witryn sięga trzeciego piętra. W samym mroku (`mrok`) niebo nad głową jest śliwkowe zamiast prawie czarnego, a z wysokości dachów 1,5 raza mocniej. Przy `elewacje` lampiony z daleka mają 0,92 swojego światła zamiast 0,75.
  - Bez dodatkowego przebiegu i drugiego rysowania miasta. Pomiary i różnice wobec szkicu są w opisie PR.
  - **Dla P2:** gdy telefon nie wyrobi, najpierw ujmuje się tę część (`neony` poza `full` na `low`), bo gęstość siatki nie zmienia kosztu piksela, tylko pamięć i pracę procesora.
- **Stan P1d-2b (27.12), światło neonów na bruku i w barwnej mgle, za `?look=neony` i w `?look=full`.** Obraz domknięty w wersji z trzeciej oceny decyzją użytkownika z 27.12 (wiersz P1d-2b), choć bruk i zgodność z wizją mają po 6, czyli poniżej progu 7. Światło na postaciach zostaje w porcji c.
  - **Bruk** (`npr/neon-air.ts`, `NeonField.street`): osobna płaska warstwa siatki, światło 42 cm nad ulicą, jeden odczyt na piksel. Między światłami bruk jest fioletowy, przy szyldzie przechodzi w jego barwę. Barwę daje najmocniejsze światło (sześcian siły), a szyldy ważą więcej od witryn i latarń. Bursztyn latarń i witryn idzie na bruku w blady fiolet.
  - **Mgła** (`NeonField.mist`): średnia siatki z komórek 4 m razy ławice 33 i 10 m, 8 odczytów na drodze do oka na komputerze i 4 na `low`, do 96 m. Bez osobnego przebiegu i rozmycia, które ma wizja. Leży na wszystkim oprócz postaci, rzeczy w ich rękach i świecących powierzchni.
  - **Witryny** (`npr/shop-fronts.ts`): barwa i roleta witryny są przy neonach losowane w liczbach całkowitych, tak samo w shaderze i w siatce, więc na ścianie bez drzwi gry światło ma barwę witryny, przed którą pada. Za drzwiami gry numery witryn się rozchodzą (brak 11). Gra bez `neony` losuje je jak dotąd.
  - **Po skoku** światło wschodzi od gracza na zewnątrz, w miarę liczenia bloków, zamiast czekać na całe okno.
  - Nowy śliwkowy kolor nieba nad dachami też wymaga `neony`: sam `mrok` zostaje jak przed tą porcją.
  - Pomiary i testy są w opisie PR. Telefon nie był mierzony.
  - **Braki do P1c: 1–10 z trzeciej oceny, 11 ze sprawdzenia kodu.** L to jasność, h odcień, nas. nasycenie; liczby docelowe po strzałce.
    1. Bruk pod różowymi witrynami OBRĄCZKI I SYGNETY nie ma różu (1 m od szyb L 0,17, h269, nas. 0,37) → pas 0–2,5 m: h320–335, nas. 0,40–0,45, L 0,17–0,21, wygaszony do fioletu na 4 m. Najważniejszy.
    2. Szare plamy przy żółtych witrynach: na prawo od OBRĄCZEK (L 0,27, nas. 0,08) i przed SREBRNĄ KROPLĄ (L 0,19, nas. 0,15) → nas. co najmniej 0,30, L do 0,18; przed KROPLĄ h30–40, przy OBRĄCZKACH h300–330.
    3. Bruk przy drzwiach NEON KOI najsłabszy tam, gdzie powinien być najmocniejszy (1 m: L 0,23, h310, nas. 0,25) → od progu do 3 m h325–335, nas. 0,42–0,48, L 0,17–0,20.
    4. Bruk przed RAMEN oliwkowobrązowy (L 0,21, h38, nas. 0,41) → nas. 0,50–0,55 w promieniu 2,5 m, L 0,20–0,22, dalej szybszy spadek do fioletu.
    5. Dół kadru kliniki za jasny i jednolity (mediana L 0,15, cienie 34%) → między światłami L 0,09–0,11, zieleń KLINIKI najwyżej 3 m od ściany.
    6. Bruk pod latarniami i środek deptaka z kamery gracza (L 0,19, blada plama bez kształtu) → L 0,12–0,14, h265–285, nas. 0,40.
    7. Mgła na `low` piaskowobrązowa (klinika L 0,36, h42, nas. 0,37; deptak h26, nas. 0,39) → nas. do 0,28, h340–10, w klinice L do 0,30.
    8. Mgła na `high` bez jaśniejszych kłębów przy światłach (koniec deptaka p90 L 0,37) → p90 0,45–0,50 przy latarniach i kurtynach, mediana bez zmian (0,29). Mniejszy.
    9. Koniec deptaka z wysokości gracza i okolice Bramy Krakowskiej w piaskowej mgle (h26–29, nas. 0,37–0,40) → h345–10, nas. do 0,30. Mniejszy.
    10. Po teleporcie i wczytaniu przez ok. 20 klatek widać ciemny płat mokrej jezdni o ostrych brzegach → światło bruku w pierwszych 10 klatkach albo zaczernienie przejścia. Mały.
    11. W domach z drzwiami gry światło za drzwiami nie zgadza się z witryną: siatka światła numeruje witryny od początku ściany (`shopSources`), a narysowany parter za otworem drzwi zaczyna od zera (`walls`, `runOn` „upper”). Do 260 m od kliniki 11 z 1795 świateł ma inną barwę niż szyba albo świeci przed roletą (np. KLINIKA, dom 1423: przy (322,4; -73,8) szyba różowa, światło ciepłe, przy (325,4; -73,8) odwrotnie), a 18 stoi w otworze drzwi → 0 i 0, z testem domu z drzwiami. Poprawka zmienia kilka plam na bruku, więc nie weszła do przyjętego obrazu.
- **Stan P1c (27.12), mokra ulica, za `?look=mokro` i w `?look=full`; obraz przyjęty 27.12.** Działa tylko razem z `kreska`, `mrok` i `neony`, a bez parametru gra się nie zmienia. Zastępuje etapy 2a, 2b i 2c z ADR-0084.
  - **Odbicie na komputerze** (`npr/wet-mirror.ts`, `wet-mirror-pass.ts`): trzy przebiegi przed farbą, cieniem styku i kreską. Pierwszy zmniejsza obraz, drugi idzie odbitym promieniem po głębi (42 kroki na `high`, 24 na `medium`) w połowie rozdzielczości, trzeci nakłada wynik i koła latarń. Grunt zapisuje w alfie sceny, czy to kamień, brzeg kałuży, czy woda. Poza kadrem odbicie bierze barwę z siatki światła neonów.
  - **Odbicie na telefonie** (`npr/wet-panes.ts`, `renderer/mapcity/wet-pane-feed.ts`): bez dodatkowego przebiegu. Grunt liczy trafienie w 16 najbliższych szyb do 45 m i smugi świateł z siatki.
  - **Malowane smugi** szyldów i lamp są pod mokro schowane. Skrawek trawnika do 40 m² jest pod mokro brukiem.
  - **Światło na bruku i mgła** (`neon-field.ts`, `neon-air.ts`) mają pod mokro osobne liczby: witryna świeci na bruk do 4,4 m, szyld na ścianie do 3,2 m, bursztyn w mgle idzie w róż, a przy światłach mgła jest gęstsza.
  - **Braki z P1d-2b.** 11 zamknięty: w sondzie do 260 m od kliniki 0 świateł w złej barwie i 0 w otworze drzwi (było 11 i 18), z testem domu z drzwiami. 1–9 poprawiane razem z odbiciami i przyjęte w obrazie; liczb docelowych nie zmierzono osobno, bo odbicie leży na tym samym pikselu co światło. 10 (ciemny płat przez ok. 20 klatek po teleporcie) nie był w tej porcji ruszany.
  - **Zostaje:** G-2133 (teren wczytany po świetle), G-2134 (światło na pomostach mostów) i brak 10. Dalej niż ok. 40 m od oka, na kamieniu i na wodzie, odbity promień trafia we własny bruk i odbicie słabnie.
  - Pomiary i testy są w opisie PR. Telefon i prawdziwa karta graficzna nie były mierzone.
- **Stan P1d-2c (28.12), światło neonów na postaciach, za `?look=neony,postacie` (np. `?look=full,postacie`), wyłączone.** Bez `postacie`, także w `?look=full`, program postaci jest ten sam co przed tą porcją.
  - **Odczyt** (`npr/figure-neon.ts`): raz na klatkę na postać, na procesorze, z siatki `neon-field`. Kierunek i siłę dają trzy pary odczytów wokół tułowia, a barwę najmocniejszy szyld (`NeonField.signAt`), nie mieszanka z komórki, więc `low` ma ten sam odcień. Światło idzie za postacią w 0,35 s, po skoku o ponad 4 m od razu.
  - **Shader postaci**: trzy uniformy na postać, bez nowych tekstur i przebiegów. Krawędź w barwie szyldu zastępuje krawędź dzielnicy z mroku, na ciemnej tkaninie od strony szyldu leży słaby odcień. Skóra i jasna tkanina biorą 30% krawędzi, czyste barwy (kokarda) nic.
  - **Tłum** jest jedną siatką z klocków: jego program dostaje światła 16 najbliższych oświetlonych mieszkańców, z 25% siły, bo pełna robiła z głowy kolorowy pierścień.
  - **Gdzie go nie ma**: w dzień, pod dachem domu i przy zgaszonym szyldzie.
  - **Nieruchomi ludzie z siatki mebli** (`bakeFigure`) go nie mają: leżą w jednej siatce z meblami i programem mebli, bez własnego środka, a krawędzi w barwie dzielnicy też nie dostają.
  - Pomiary i testy są w opisie PR. Telefon i prawdziwa karta graficzna nie były mierzone.
- **Stan P3a-3, porcja a (28.12), ściany centrum, za `?look=elewacje`; obraz przyjęty 28.12.** Bez `elewacje` tekst shadera i siatki miasta są te same co na main.
  - **Stan ściany** to jedna liczba na dom: 0 zadbany, 1 pełne ubytki, 2 zaniedbany. Centrum ma `CENTER_STATE` = 0,5 (`facade2077/state.ts`), a co drugi dom 0,625: ślady wieku, czyli wariant 2 wybrany przez użytkownika 28.12 („Ściany wariant 2 z wąską poprawką z Twoimi uwagami”). Goła cegła zajmuje od 0,40 do 1,17% frontu. Klinika, apteka obok i Ramen (`FacadeDesign.bare`, stan 0,75) mają po trzy szerokie miejsca, razem 2,1 do 2,6% frontu, żeby stara cegła czytała się z ulicy.
  - **Znak ściany** (`npr/worn-mark.ts`): wielokrotność 64 w `uv2.y` niesie długość ściany (do 20 przęseł) i stronę rynny albo rodzaj detalu, a alfa koloru (0,8825 do 0,945) stan, piętra pól sieci i liczbę pięter. Szyby nadbudów mają znak od 4096.
  - **Shader** (`npr/wall-wear.ts`, `wall-coat.ts`, `wall-net.ts`, `wall-inserts.ts`): jedna tekstura wzorów (szumy, spękania, sieć) i pociągnięcia pędzla w alfie tekstury farby. Telefon (`WORN_LITE`) ma mniejszą teksturę, mniej odczytów i shader bez rysunku kanału i czujnika, a panel i ścieżki namalowane bez brył; kanału i czujnika tam nie ma.
  - **Wstawki** (`facade2077/inserts.ts`): panel serwisowy, kanał instalacyjny, czujnik i ścieżki obwodu, od dwóch rodzajów na dom, z odstępem od ubytków, rynien i pól sieci. Panel stoi centymetr nad głową swojego pola, gdy pod gzymsem jest miejsce, a front razem z diodami świeci poniżej 2% powierzchni. Pas sieci nad parterem mają klinika i apteka obok.
  - **Koszt** wobec main z `?look=full,elewacje`, maszyny bez karty graficznej: klatka na `high` +11 do 14%, na `medium` +12 do 13%, na `low` +33 do 36%. Na `low` zużycie ściany to 16 do 18% klatki i żadna jego część osobno nie daje więcej niż 2%, więc bez zmiany obrazu nie ma czego zdjąć. Telefon i prawdziwa karta graficzna nie były mierzone; bez tego pomiaru `elewacje` nie wchodzi dla gracza. Testy i reszta liczb są w opisie PR.
- `?look=elewacje` zostaje po P2, dopóki P3a nie wejdzie dla gracza.

**Nadbudowy 2077 (użytkownik, 22.12):** „Obecne nadbudowy nie do końca mi się podobają więc masz tam swobodę twórczą aby dopasować to klimatem - niektóre z nich kończyły się jako nieforemne nakładki brył - klimat z wizji znacznie bardziej mi odpowiada i ma wpasowane nadbudowy, również te "przytłaczające"”.
- Przyczyna w kodzie (`vertical-plan.ts`, `planTiers`): wielkość, przesunięcie, rodzaj i kolor każdej warstwy są losowane osobno, warstwa bywa szersza od niższej bez podparcia i nie trzyma linii frontu ani osi okien.
- Nowa zasada: widoczna konstrukcja nośna, oś i linia frontu kamienicy, jedna rodzina i paleta na budynek, dach i ślady życia. Dwa rodzaje: wpasowane (1–3 piętra) i przytłaczające (4–8 pięter, wielka konstrukcja, jeden motyw, mało świateł).
- Wysokość bryły z symulacji (`rise`) i odstęp 5 m od zabytków zostają, więc złoty hash się nie zmienia.
- **Wzór układu (użytkownik, 22.12):** „Ten układ ze screena powyżej jest świetny, ma dużą warstwowość i angażuje”, o dachach i ulicy z wizji (`proby/gen22/nadbudowy/wzor-uzytkownika.png`). Sześć warstw od gracza w głąb: kable i lampiony; gzyms, szczyty i szyldy; ciemny dach ze świecącą oranżerią lub tarasem; wyższe, węższe piętro stalowe; maszty, zbiorniki i reklamy; dalekie wieżowce i niebo. W kadrze ulicy i dachów ma być czytelnych co najmniej 5 z 6 (próg orkiestratora), a niezależny oceniający liczy je na arkuszu zgodności z wizją.
- **P3b-2, głębia (użytkownik, 24.12, po #2072):** nadbudowy i ich okna mają mieć tę samą głębię co fasady; dziś wyglądają „trochę jak płytka tekstura”. Etap idzie po P1b, przed Bramą Krakowską.
  - Przyczyna: okno fasady liczy `toon-rooms.ts` (szyba cofnięta 0,20 m, ościeże, pokój z paralaksą), a okno nadbudowy to płaski świecący wielokąt z `litPane` (`superstructure/glow.ts`).
  - Wzorzec z wizji: szyba cofnięta 0,14 m, opaska łuku, gzyms, stalowe słupki, kuta poręcz przed oknem, ten sam materiał szyby na fasadzie i nadbudowie.
  - Kurtyny neonów: pręt co 0,45 m i ok. 10 cm grubości na zwisającej lince, krótkie nad osią ulicy (1 m), długie przy ścianach (do ok. 4,6 m), zawieszone 9,4–9,8 m nad ulicą, czyli pod koronami.
  - Warunki: ocena głębi co najmniej 7/10 obok wzoru użytkownika, zmierzona paralaksa, zero nowych wywołań rysowania, bez podnoszenia limitu wierzchołków.
  - **Stan P3b-2 (25.12), za `?look=elewacje`.** Szyba nadbudowy jest płaskim wielokątem na licu ściany, a dziurę w ścianie rysuje shader: ościeże 0,16 m (nadproże ciemne, parapet w świetle, jeden bok ciemniejszy), rama 5 cm, szprosy 4,5 cm grube na 6 cm, balustrada i pokój za szybą. Nowych wierzchołków na to nie ma.
  - **Wybór drogi:** osobna funkcja `superPane` (`npr/toon-panes.ts`, define `PANES`) w tym samym materiale, a nie gałąź w `facadeRoom`. Fasada liczy swoje okno z siatki okien ściany, a nadbudowa ma je zapisane w rogach wielokąta (uv, uv2 i alfa koloru), więc gałąź musiałaby ominąć całą pierwszą połowę `facadeRoom`. Promień, pokój mieszkania i sklepu, lampa, odbicie nieba i odległości zanikania są wspólne (`toon-rooms.ts`, jedno źródło). Piksel fasady płaci jedno porównanie, a bez `?look=elewacje` program jest taki jak dotąd.
  - Pokoje: mieszkanie, kapsuła sypialna, oranżeria, bar, warsztat, biuro i magazyn. Szyby jednej sali patrzą w ten sam pokój, więc regał albo człowiek przechodzi z okna do okna. Telefon ma tę samą głębię szyb, bez brył ościeży i parapetów.
  - Ściany nadbudów dzieli na płyty 1,15 × 1,70 m shader (`plated`), doszły parapety, żebra i słupki. Trójkąty z bliska: 8378 przed, 8334 po, limit 8500 bez zmian.
  - Kurtyny neonów (G-2086) mają osobny plik `mapcity/neon-curtain.ts`. Drony niskich patroli omijają losowe kurtyny tam, gdzie wiszą (`spanCurtain`, ADR-0058 etap 7b), a nad stałymi rzędami deptaka przelatują: pas wznosi się do 5,7 m ze stromością najwyżej 0,7 (`LEAP_SLOPE`, `PatrolLane.lifts`), więc bez parametru i z nim jest 11 pasów w tych samych miejscach. Pod każdym prętem w mieście jest co najmniej 3,4 m do narysowanej ulicy, także na skarpie (dawna kurtyna schodziła do 0,6 m).
  - **Po ocenie obrazu (25.12):** mury mają trzy barwy ściany z karty wizji i rdzę (`colors.ts`) oraz własną siłę światła w nocy 0,36 swojej farby (`SUPER_MARK` w alfie wierzchołka, `superNight`), bez zmiany `DUSK_LOOK`. Mocniejsze światło ulicy wygrywa, nie dodaje się.
  - Szyba rysuje w swoim obrysie opaskę 10 cm i parapet, więc nie dochodzą wierzchołki. Oranżeria ma ścianę 1,70 m, pięć rzędów szyb do kalenicy i złote sterczyny. Wodociąg ma po dwa świecące wizjery w zbiorniku, Jarzmo trzy zapalone okna; udział światła w obu zostaje pod progiem cichego domu 0,05.
  - Na deptaku kurtyny wiszą w sześciu stałych rzędach (`CURTAIN_ROWS`: trzy na wschód i trzy na zachód od kliniki, co 12-13 m, linka 9,4-9,8 m nad brukiem), a losowe na tym odcinku odpadają (`curtainSpans`). Pręty mają cztery barwy z wizji, udział barwy dzielnicy 0,25 bez wybielania (jasność i nasycenie zostają własne), światło najwyżej 1 na kanał i nie są węższe niż 2 piksele, z tym słabszym światłem (`ROD_LOOK`).
  - Druga kontrola (25.12): światło z okien i lamp nadbudów ma własne ziarno szyldu (`LAMP_SEED`) i nie przebarwia się na neon dzielnicy. Każda plama światła jest zwrócona do patrzącego (połowa była odwrócona i niewidoczna), zewnętrzne łuki Akweduktu mają opaskę 26 cm i światło sali na całej grubości muru.
  - **Trzecia ocena obrazu (26.12):** pręt szerszy niż 3 piksele ma rdzeń w 60% biały i miękką obwódkę do 1,5 promienia (`ROD_LOOK`), zieleń nie bierze barwy dzielnicy. Rzędy deptaka mają zestawy barw wzoru: cztery, turkus z fioletem, fiolet z różem (zmienia „cztery barwy na przemian” z 25.12). Pręty rzędu zaczynają się 1,75 m od ściany, za szyldami. Pierwszy zachodni rząd stoi przed kablami lampionów.
  - Oranżeria czyta się jako jedna sala: żebra i donica na jednej wysokości, dwie osoby, świecący szczyt, szprosy 2,8 cm i co trzeci 5,5. Lampy sal i oranżerii wiszą w całych krokach od ścian (`lampStep`), więc żadnej nie ucina ściana. Górne krawędzie i opaski są chłodno liliowe, dwa razy jaśniejsze od muru (`SuperColors.trim`), a nocne światło muru ma nasycenie karty bez wyższej jasności.
  - **Czwarta ocena obrazu (26.12):** wszystkie szyby jednej sali podają jedną jej szerokość (`paneMeta`), więc lampy i osoby są w tym samym miejscu za każdą z nich. Lampy oranżerii wiszą 0,2 m za szkłem na 2,3 m i są całe z ulicy, z 9 i 12 m, z dachu naprzeciw i z dachu za szczytem. Szczyt jest łukiem z wachlarzem szprosów na 0,95 promienia sklepienia, wszystkie jego pola świecą. Opaska ma nocą 1,8 siły muru, dniem trzy czwarte tego i połowę liliowego. Rdza ma nocą nasycenie 1,3 zamiast 1,7. Poręcze galerii, oranżerii i gołębnika są prawie czarne, a pręty co 0,24 m przed oranżerią rysuje shader. Trójkąty z bliska: 8334 z 8500.
- **P3b-3, lampiony (26.12), za `?look=elewacje`; obraz przyjęty 26.12.** Nad deptakiem x 246-404 wiszą stałe wachlarze z wizji: 15 miejsc, 48 kabli, 640 lampionów co 1,55 m, jeden kolor na kabel. Losowe kable na tym odcinku odpadają (`quietSpans`), a w reszcie miasta za przełącznikiem zmienia się tylko wygląd lampionu.
  - **Układ jest tabelą** (`mapcity/lantern-lines.ts`), a nie losowaniem przy budowie komórki. Każdy zaczep znaleziono raz w narysowanym mieście: na tynku, 30 cm od okien, poza szyldami, prętami, balkonami i koronami drzew, co najmniej 4 m od zabytku i kościoła. Kabel trzyma hak z płytką, a ostatni wachlarz wisi na maszcie 2077 stojącym przed kościołem Świętego Ducha, nie na murze. Test `lantern-lines.test.ts` sprawdza to samo na trójkątach, więc zmiana elewacji, która wejdzie w kabel, pada w teście. Przy x 286 są dwa kable zamiast trzech, bo trzeci przecinałby koronę drzewa.
  - **Lampion:** ciemna bryła z czapką i zawieszką w bliskiej siatce komórki, szkło w siatce szyldów (`lantern-shader.ts`), bez nowych wywołań rysowania. Ramka wygasa między 8 a 17 m, a jasny środek między 18 a 35 m, dalej szyba świeci równo i ma co najmniej 2 piksele, jak pręt kurtyny. Dniem szkło jest zgaszone.
  - **Telefon:** kable i jeden świecący kwadrat na lampion, zwrócony do patrzącego, 2,7 tys. trójkątów w komórce kliniki. Na komputerze jej bliska siatka rośnie o 38,1 tys. wierzchołków (110,6 → 148,7), z tego 36,6 tys. to kable i lampiony, a siatka szyldów o 15,8 tys. (5,5 → 21,2).
  - Nadbudowy: za kablami i lampionami znika średnio 3,7% wierzchołków, za losowymi 4,0%; najgorszy dom ma o 1,3 punktu więcej. Niskie patrole przelatują nad kablami jak nad rzędami kurtyn (`lineBoxes`), a pas, który losowe kable ucinały na x 371, sięga teraz x 360.
  - Dla P1d-2: `streetLanterns()` podaje położenie i kolor każdego lampionu.
- Kolejność: projekt z rysunkiem i krytyką, potem 9 domów przy klinice po P3a-2, za `?look=elewacje`, potem reszta miasta z tego samego zestawu.

**Warstwa 2077 na zabytkach (użytkownik, 22.12):** prawdziwa bryła, wysokość i historyczny detal zostają nietknięte. Klimat dokłada osobna warstwa, którą w świecie gry dałoby się zdjąć: rusztowania i siatki, kable, lampiony, hologramy, światło neonów na murze, mokry bruk pod nim. Szczegóły niżej to propozycja orkiestratora:
- **Wariacje (użytkownik, 22.12):** „I na trochę wariacji przy zabytkach aby pasowały do nowego stylu pełna moc - myślę, że dodadzą unikatowości”. Łagodzi zdanie o nietkniętym detalu: wolno zmienić detal, materiał, kolor i światło oraz dodać stałe elementy z 2077. Zostają: miejsce, obrys, główna bryła i znak, po którym zabytek poznaje się od razu.
  - Miara (propozycja): jedna wyraźna wariacja na zabytek plus drobne; osoba znająca Lublin rozpoznaje go z ulicy bez podpisu.
  - Kurator wpisuje każdą wariację do `docs/topografia.md` jako odstępstwo zamierzone.
- Warstwa stoi na gruncie, na własnych podporach albo na sąsiednich domach; stałe elementy tylko jako wariacja; herby, portale i napisy pozostają odsłonięte.
- Sylwetka zabytku i jego znak rozpoznawczy (hełm, attyka, wieża) mają być czytelne z ulicy, za dnia i nocą. Kurator topografii potwierdza, że obrys i główna bryła się nie zmieniły.
- Każdy ważny zabytek (Brama Krakowska, Brama Grodzka, Trybunał, zamek, katedra) dostaje własny pomysł z powodem w świecie gry. Pozostałe z 147 zachowanych budynków biorą warstwę z rodziny.
- Miejsca kultu i pamięci: bez reklam i hologramów handlowych; tylko światło, kable i ślady czasu.
- Projekt przed P3c (Stare Miasto): jeden zabytek na próbę, Brama Krakowska, arkusz przed i po dla użytkownika. Projekt po niezależnej ocenie (24.12, wszystkie kryteria od 7 do 8) i zgodzie kuratora: `docs/plany/brama-krakowska.md`; czeka na wybór koloru snopów.
  - **Wybór (użytkownik, 23.12):** „Wybieram złotą rysę z murem światła”. Wyraźna wariacja: pęknięcie po drążeniu metra, sklejone złotem jak kintsugi, od wieży do łuku, z obu stron bramy. Zdejmowalne: osiem snopów światła nad linią dawnego muru (za kamienicą obok), złote spoiny bruku w stronę metra, pomost z czujnikami, trzy girlandy. Znikają różowe linie gzymsów, pasy LED na hełmie i ekran „STARE MIASTO”.
  - Bez zmian: obrys, bryła, wysokości, hełm, blanki, wnęka z obrazem, tablica muzeum, wolny przejazd. Najwyżej 3 światła na widok. Przed budową: plansza połączonej wersji (też bez deszczu i w dzień), ocena kuratora i obrazu, wpis w `docs/topografia.md` (zmienia T-034).

**Megabudowle:** zostają dzisiejsze (ADR-0063, ADR-0067). Wachlarz Tessenu z wizji odpada, tak jak pozostałe megabudowle z wizji. Dalekie wieże dostają w P1 tylko nowe światło i mgłę.

## Test przyjęcia P1
- Bez parametru 0 różnych pikseli na czterech migawkach NPR w tych samych warunkach przed i po.
- Zrzuty przed i po z tych samych kamer, w tym z oczu gracza (1,5 m, poziome pole widzenia 80°), nocą w deszczu i w dzień.
- Dwie sąsiednie klatki przy ruchu kamery: kreska i okna nie migoczą bardziej niż dziś (udział zmienionych pikseli podany dla obu wersji).
- Udział cieni, liczba wywołań rysowania i czas klatki z rozrzutem, dziś i po zmianie.
- Niezależna ocena osoby, która nie budowała zmiany.

## Ryzyka i czego nie wiadomo
- Koszt pokoi za oknami na prawdziwej karcie i telefonie: nie zmierzony. Przy słabym wyniku zostają tylko na wyższej jakości.
- `skyline.ts` ma 490 linii przy limicie 500, więc shader trzeba wydzielić.
- W samej wizji noc wyszła jaśniejsza niż w grze i zniknęły koła światła na bruku. Tego nie przenosimy.

## Plan zapasowy na przeciążenie: Advanced impostors
Pomysł użytkownika (22.12): „W razie mocnego dociążenia maszyny w pełnej mocy mam jeszcze pomysł na podejście Advanced impostors - ale narazie zostawiam to jako podpowiedź w razie przeciążenia jak będzie trzeba redukować - rzucam pomysł”. Nie rusza żadnej pracy sam z siebie. Reszta sekcji to ocena orkiestratora, bez pomiaru w grze.
- **Co to jest:** daleki obiekt zastępuje płaski obraz z wielu kierunków, z zapisaną głębią i normalnymi, więc nadal reaguje na światło i kreskę.
- **Kiedy sięgnąć:** etap przekracza budżet klatki albo trójkątów w `tools/perf-budgets.json`, a pomiar wskazuje geometrię w dali. Gdy wąskim gardłem są wypełnianie ekranu albo post-process, impostory nie pomogą.
- **Kolejność zastosowania:** rzeczy nieruchome i drobne z daleka (nadbudowy i ich osprzęt, drzewa z P3g, warstwa 2077 na zabytkach), potem dalekie rzędy kamienic. Megawieże na horyzoncie są już impostorami (ADR-0051, ADR-0067).
- **Tłum na końcu:** wyliczenie z projektu tłumu (ADR-0132 E9) mówi, że przy ok. 30 osobach zysk jest mały, a obrazy zajmują ok. 15 MiB i drugie tyle z normalnymi.
- **Do sprawdzenia przy próbie:** pamięć tekstur (limity 300 MiB i 100 MiB na telefonie), ciągłość kreski i koloru na granicy podmiany, brak skoku przy marszu i obrocie, czas wypiekania.

## Konsekwencje
- Kierunek dotyczy miasta. Postacie idą swoim torem (ADR-0132, ADR-0142), a P2 sprawdza je razem na jednym zrzucie.

### Projekt nadbudów (23.12, szkic poza grą)
Pliki: `proby/gen22/nadbudowy/` na gałęzi `proby/generator-22-12` (`projekt.md`, `brief-budowa.md`, arkusze).
- Pomiar dzisiejszych: w 187 z 392 domów z nadbudową (48%) warstwa jest szersza od niższej albo wystaje bez podpory; 108 domów ma `rise` i bryłę zderzeń, a na obrazie nic.
- Osiem typów z powodem istnienia: Arkada, Gołębnik, Warsztat, Kapsuły (wpasowane), Nawis, Jarzmo, Akwedukt, Wodociąg (przytłaczające); mniejsze domy dostają taras albo osprzęt. Każda część nośna ma nazwę i kontrolę podparcia, wysięg nad ulicę do 0,95 m.
- Najpierw dziewięć domów za `?look=elewacje` po P3a-2, potem reszta miasta w wersji do 145 trójkątów (szacunek +12 tys. wierzchołków przy zapasie 32 830).
- **Do poprawy przed budową:** nocą nadbudowy giną w czerni, a we wzorze użytkownika żyją światłem oranżerii i łuków. Nowa zasada: ciemne ściany i jedno skupione „serce” światła na dom, co najmniej dwa domy z dziewięciu ciche.
