# ADR-0101: Sprzedawcy Alchemii jako postacie z luźną rozmową

Status: Przyjęty (23.11, polecenie użytkownika: „Możliwe są luźne interakcje z każdym sprzedawcą. Napisz i zastosuj scenariusze. Każdy sprzedawca dostaje model.”). Zmienia ADR-0093 w punkcie o sprzedawcach jako nieruchomych figurach. Etap 1 w main (#954), sklep jako linia rozmowy w main (#1720). Reszta etapu 2 rozpisana 22.12 w sekcji „Dane do budowy (22.12)”.

## Kontekst
- ADR-0093 (O2, O5) postawił w każdym otwartym sklepie galerii i frontu figurę sprzedawcy: model `figure` z `crowd-props.glb`, wypieczony w siatkę mebli. Nie kosztuje wywołań rysowania, ale nie da się z nim rozmawiać. Lady food hallu bez postaci fabularnej (KAWA, THAI, GYROS, WOK) nie miały nikogo.
- Rozmawiać i handlować można było tylko z postaciami fabuły: Mori, Oyaji, Fumiko, Sachiko, Kenta, Goro i barmanem Neon Koi.
- Pełna postać (NPC z modelem VRM i szkieletem) kosztuje kilka siatek w każdym przebiegu. Silnik rysuje postać do 60 m bez względu na ściany i stropy (ADR-0040), więc w galerii widać by było naraz wszystkich 44 sprzedawców.

## Wzorzec
- **Barki i luźne rozmowy z NPC.** System odpowiedzi Left 4 Dead i Team Fortress 2 (Elan Ruskin, „AI-driven Dynamic Dialog through Fuzzy Pattern Matching”, GDC 2012): kwestia wybierana regułami z kontekstu (kto, gdzie, kiedy, co już padło). Do tego sprzedawcy w Cyberpunk 2077 i sklepikarze w serii Yakuza: krótkie powitanie zależne od sytuacji, kilka zdań o towarze i okolicy, potem handel albo pożegnanie.
- **Wybór wariantu deterministycznym ziarnem.** Wariant zależy od identyfikatora miejsca, a nie od losowania w chwili rozmowy, tak jak rozstawienie w `docs/zasady-lokacji.md` §5.
- **LOD postaci z histerezą.** Dyskretne poziomy szczegółu (Luebke i in., „Level of Detail for 3D Graphics”, 2002). Do tego tłum z tanich „marionetek” i pełna postać tylko z bliska, jak w „Massive Crowd on Assassin's Creed Unity” (F. Cournoyer, A. Fortier, GDC 2015).

Czym się różnimy:
- Nie ma bazy reguł dopasowywanej w czasie gry. Kryteria (pora dnia, stały klient, reputacja ulicy) są warunkami w ink.
- Wariant wybieramy raz, przy budowie treści. Sklepy jednej branży biorą kolejne głosy według skrótu `shopHash(id, 94)`, więc żadne dwa nie mówią tego samego. U Ruskina remis między regułami rozstrzyga losowanie przy każdej kwestii.
- To krótka rozmowa z wyborem tematów, a nie same barki. Kwestie przy podejściu przejął ADR-0060 (etap Z1).
- Marionetką z daleka jest figura tłumu z ADR-0041: jedna wspólna siatka dla wszystkich mieszkańców. O przełączeniu decyduje warstwa prezentacji symulacji (`RenderSync`), bo deskryptor widoku w `core/src/ports` zostaje bez zmian.

## Decyzja
1. **Kto.** Sprzedawca stoi za ladą każdego otwartego sklepu galerii i frontu (`ShopBuild.seller`, 40 sklepów) i każdej otwartej lady food hallu bez postaci fabularnej (4 lady). Razem 44 postacie. Sklep zamknięty, zakratowany albo pusty i zamknięta lada nie mają nikogo. Figura `figure` w tym miejscu znika (karty pomieszczeń: `model: figure × 1` mniej, `pnpm rooms:write`).
2. **Postać.** NPC `civilian` frakcji `civilians` z kluczem `seller-<id>` (lady: `seller-fh-<id>`). Wygląd daje pula tła po kluczu (ADR-0076: `look = fnv1a(klucz)`), więc jest stały w każdej grze. Sprzedawcy są na końcu `GAME_ACTORS`, dzięki czemu identyfikatory wcześniejszych postaci się nie zmieniają. Stoją za ladą bez AI przechodnia i bez ruchomego ciała, tak jak stały figury.
3. **Rozmowa.** `Interactable` typu `dialogue` z węzłem `seller_<scenariusz>.v<głos>`, podpowiedź `prompt.talk.seller` („Chat at the counter” / „Zagadaj przy ladzie”).
   - W sklepie zasięg wynosi 2,4 m i działa tylko z wnętrza sklepu. Nowe pole `Interactable.from` to prostokąt, w którym musi stać gracz. Bez niego sprzedawca przy bocznej ścianie odpowiadał przez ścianę z sąsiedniego sklepu i przez szybę z galerii.
   - Przy ladzie food hallu zasięg wynosi 3 m, jak u Kenty i Goro.
4. **Scenariusze** (`packages/narrative/ink/{pl,en}/sellers.ink`, mówi postać `LADA`: „Za ladą” / „Behind the counter”):
   - powitanie według pory dnia (noc, świt, dzień, zmierzch), inne dla stałego klienta. Stałym klientem jest się po pierwszej rozmowie: flaga `met_seller_<scenariusz>_<głos>`, jedna na sklep;
   - zdanie głosu, czyli kim jest ten sprzedawca;
   - trzy tematy, każdy raz w rozmowie: towar, plotka z okolicy (Lublin 2077, Hebi, Tessen, Kagami, Neon Koi, bez treści aktów) i pytanie o samego sprzedawcę;
   - pożegnanie głosu;
   - przy wrogiej ulicy (`civilians_tier == "hostile"`) jedno zdanie i koniec.
5. **Rysowanie (LOD).** Sprzedawca ma składnik `standIn`, czyli widok figury tłumu z tym samym `look`. `RenderSync` wysyła pełny widok NPC tylko wtedy, gdy gracz stoi na tym samym piętrze (|dy| < 2 m) w promieniu 6 m. Wraca do figury po przekroczeniu 8 m albo 2,5 m w pionie. To stan przejściowy: etapy T1–T7 z ADR-0132 zastąpią figury osobami z generatora (użytkownik 22.12). Zmianę obrazu robi `despawn(id, "unloaded")` i ponowny `spawn`, bez animacji upadku. Symulacja tego nie czyta, więc złoty hash się nie zmienia.

## Spis scenariuszy
| Scenariusz (węzeł) | Głosy | Sklepy (głos) |
|---|---|---|
| apteka (`seller_pharmacy`) | 4 | MEDIX p2-s1 (1), APTEKA NOVA p0-w3 (2), FARMA PLUS l1-3 (3), MEDIFARM p1-w1 (4) |
| tatuaż (`seller_tattoo`) | 4 | SUMI INK p0-s1 (1), IREZUMI p1-w2 (2), INKSPOT p2-s3 (3), BLACK LOTUS l1-4 (4) |
| lombard (`seller_pawn`) | 2 | LOMBARD p1-w3 (1), SKUP p0-n2 (2) |
| syntetyczne jedzenie (`seller_synth_food`) | 4 | KONBINI l1e-1 (1), SOYA MAX p0-n1 (2), NOODLE BOX l3-w1 (3), SYNTHMART p1-n1 (4) |
| elektronika (`seller_electronics`) | 3 | VOLTAGE p1-s2 (1), CYBERDECK l2-s1 (2), OMNIBYTE p2-e0 (3) |
| kwiaciarnia (`seller_florist`) | 2 | PLASTIFLORA p1-n3 (1), BONSAI l2-n3 (2) |
| serwis (`seller_repair`) | 4 | REBOOT p2-n3 (1), CHIPFIX p0-w1 (2), DATAFIX l2-n6 (3), FIXPOINT p1-e1 (4) |
| wszczepy (`seller_implants`) | 3 | CHROMEDOC p2-n1 (1), SPLOT p1-e3 (2), SYNAPSE l2-s3 (3) |
| kantor (`seller_crypto`) | 4 | BITBANK l2-s4 (1), BITKANTOR p1-s1 (2), KOINEX p2-e2 (3), KANTOR p0-e3 (4) |
| odzież (`seller_clothing`) | 4 | NEONSKIN p0-w2 (1), NIGHT SILK l1-1 (2), KAWAII WEAR p2-w2 (3), SHIBUYA l2-n1 (4) |
| VR i automaty (`seller_vr`) | 3 | HOLODROM p0-e1 (1), DREAMDECK p2-w1 (2), ARCADIA l3-w2 (3) |
| broń (`seller_arms`) | 3 | TETSU p0-e0 (1), OKAMI ARMS l2-n5 (2), HAGANE ARMS p2-w3 (3) |
| kawa (`seller_coffee`) | 1 | KAWA, food hall |
| kuchnia tajska (`seller_thai`) | 1 | THAI, food hall |
| gyros (`seller_greek`) | 1 | GYROS, food hall |
| wok (`seller_wok`) | 1 | WOK, food hall |

Razem 16 scenariuszy i 44 głosy. Przydział głosów liczy `SELLERS` w `packages/sim/src/content/alchemia/sellers.ts`; tabela pokazuje stan z 23.11. Nowy sklep danej branży potrzebuje nowego głosu w ink, a test `alchemia-sellers` pilnuje, żeby głosów nie zabrakło.

## Koszt wydajności
Pomiar z 23.11, Playwright i SwiftShader, `seed=3`, kamera TPP. Trzy ujęcia: galeria P1 przy schodach ruchomych (patrząc na zachód), wnętrze apteki p1-w1 przed ladą i food hall P3. Liczby to wywołania rysowania / aktywne siatki.

| Ujęcie | main (figury) | wszyscy jako pełne NPC | etap 1 (LOD 8/10 m) | etap 1 (LOD 6/8 m, przyjęty) |
|---|---|---|---|---|
| galeria P1, `models=off` | 198 / 80 | 376 / 109 | 212 / 83 | 204 / 81 |
| apteka p1-w1, `models=off` | 177 / 70 | 277 / 74 | 193 / 74 | 193 / 74 |
| food hall P3, `models=off` | 223 / 89 | 341 / 99 | 223 / 89 | 223 / 89 |
| galeria P1, modele VRM | 355 / 99 | 1386 / 339 | 417 / 123 | 383 / 105 |
| apteka p1-w1, modele VRM | 326 / 84 | 1035 / 116 | 407 / 116 | 407 / 116 |
| food hall P3, modele VRM | 458 / 160 | 1243 / 237 | 458 / 160 | 458 / 160 |

- Sprzedawcy jako zwykłe NPC z modelami VRM dają od 1035 do 1386 wywołań rysowania, czyli od 1,6 do 2,1 raza więcej niż budżet sceny `models` (651 / 222). Bez modeli dają od 277 do 376 wywołań, na granicy budżetu `alchemia-tpp` (380 / 146). Dlatego etap 1 rysuje ich jako figury tłumu, a pełną postać tylko z bliska.
- Przyjęty LOD 6/8 m dokłada w galerii P1 6 wywołań i 1 siatkę bez modeli, a 28 wywołań i 6 siatek z modelami (1 pełny sprzedawca w kadrze, 15 ubranych postaci zamiast 14). W aptece przed ladą dokłada 16 / 4 bez modeli i 81 / 32 z modelami (2 pełne postacie). W food hallu nie zmienia nic. Wszystkie ujęcia mieszczą się w budżetach scen Alchemii i sceny `models`.
- Pełny sprzedawca z modelem VRM kosztuje od 30 do 40 wywołań rysowania. Figura tłumu nie kosztuje żadnego, bo trafia do istniejącej siatki tłumu (około 1,1 tys. trójkątów na figurę).
- Ilu sprzedawców jest naraz pełnymi postaciami, liczone na komórkach 0,5 m, do których dochodzi gracz na P0, P1 i P2. Przy 6 m na tym samym piętrze: najwyżej 3, średnio od 0,6 do 0,8. Przy 8 m: najwyżej 4, średnio od 1,2 do 1,4.
- Symulacja: nieruchomi sprzedawcy nie dodają zapytań indeksu brył (fala w `level-chase-cost.test.ts`: 295,7 na krok z nimi i bez nich). Jako przechodnie z AI dawali 339,7, ponad limit 320.

## Dane do budowy (22.12)

### Stan na main
- Etap 1 (#954): 44 sprzedawców w `packages/sim/src/content/alchemia/sellers.ts`, 16 scenariuszy w `packages/narrative/ink/{pl,en}/sellers.ink`, figura z daleka i pełna postać z bliska (6 m i 8 m, `packages/sim/src/presentation/stand-in.ts`). Sklep jako linia rozmowy (#1720).
- Bez rozmowy stoi 9 figur, a 3 kioski deptaku nie mają nikogo. Razem 12 stanowisk:

| Nr | Stanowisko | Miejsce (x; y; z) | Kod | Scenariusz |
|---|---|---|---|---|
| 1 | stragan z kwiatami | 444,4; −1,1; 15,1 | `alchemia/deptak-stalls.ts:117` | `seller_florist`, nowy głos 3 |
| 2 i 3 | stragany z warzywami | 448,1; −1,9; 33,1 oraz 449,8; −2,1; 37,3 | jak wyżej | nowy `seller_vegetables`, 2 głosy |
| 4 | kucharz nocnego wózka | 451,05; −0,4; −6,1 | `alchemia/deptak-night.ts:202` | nowy `seller_yatai` |
| 5 i 6 | kioski placu „stairs” i „corner” | 388,7; −1,8; −6,3 oraz 382,6; −1,9; −5,7 | `alchemia/front-plaza-cafe.ts`, `PLAZA_KIOSKS` | nowy `seller_kiosk`, głosy 1 i 2 |
| 7 | barista L2 | x 395,6; z 8,0 | `alchemia/front-rooms.ts:122` | `seller_coffee`, nowy głos 2 |
| 8 i 9 | barman i kucharz grilla L3 | x 411,0; z 30,3 oraz x 424,6; z 29,6 | `alchemia/front-l3.ts:163-164` | nowe `seller_bar`, `seller_grill` |
| 10 i 11 | kioski deptaku: MPK, Ruch | 441,6; −0,5; −5,0 oraz 442,6; −0,7; 2,4 | `DEPTAK_KIOSKS` | `seller_kiosk`, głosy 3 i 4 |
| 12 | kiosk naprawy telefonów | 445,9; −1,3; 20,7 | `DEPTAK_KIOSKS` | `seller_repair`, nowy głos 5 |

- Okienko z cebularzami (443,5; 9,4) jest trzynastym stanowiskiem i należy do wyróżnika „Smak nie kłamie” (ADR-0140). Plac Litewski zostaje tłem (decyzja użytkownika 18.12).

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 2a | stanowiska 1–9: figura zamieniona 1:1 na sprzedawcę z `standIn`, rozmowy pl i en | M | nic | `sellers.ts`, `deptak-stalls.ts`, `deptak-night.ts`, `front-*.ts`, `sellers.ink`, karty lokacji |
| 2b | godziny pracy: pole `hours` obok `when` (`Presence`), wózek nocny złożony w dzień | M | 2a | `sim/src/world/presence.ts`, `presence-sync.ts`, `actor-spawner.ts`, `stream-keys.ts`, `dormant-restore.ts`, `engine/src/renderer/alchemia/deptak-night-geometry.ts` |
| 2c | wnęka okna w modelu kiosku i sprzedawcy 10–12 | M | 2a | `engine/src/renderer/mapcity/prop-civic.ts:72`, `sellers.ts`, `sellers.ink` |
| 2d | handel: kwiaciarnia i naprawa telefonów | M | 2a, 2c | `core/src/shop/shops.ts`, `core/src/items`, `sellers.ink`, `m0.ink` (Ume), `m4-targ.ink` (Hana), `i18n` |

Kwestie przy podejściu przeszły do ADR-0060 (etap Z1). Wygląd według branży (dawny etap 2e) przejął ADR-0132, etap T5: strój branży, a z daleka ta sama osoba w lżejszej wersji. Warunek przyjęcia dla T5: kucharze i bariści mają fartuch, a żaden sprzedawca nie zmienia wyglądu między wczytaniami. Etapy 2a i 2b budują na dzisiejszym `standIn` i nie czekają na T1.

### Wartości
| Wartość | Liczba | Źródło |
|---|---|---|
| stragany i kioski | 10:00–19:00 | przyjęte 22.12 w przeglądzie, bez pomiaru |
| barista L2 | 7:00–22:00 | jak wyżej |
| bar i grill L3 | 17:00–3:00 | jak wyżej |
| nocny wózek | 20:00–4:00 | jak wyżej, zgodne z „Długiem sceny” w `docs/lokacje/alchemia-deptak.md` |
| zasięg rozmowy: lada w budynku / stragan i kiosk | 2,4 m / 3 m | kod: `SHOP_REACH`, `KITCHEN_REACH` |
| zmiana figury w postać | 6 m, powrót 8 m | kod, pomiar z 23.11 wyżej |
| zniknięcie po godzinach | gracz dalej niż 20 m albo stanowisko poza kadrem | propozycja bez pomiaru: figury i tak nie widać z bliska, a reguła „poza wzrokiem” działa już w planach dnia (ADR-0108) |
| głębokość wnęki w kiosku | 0,6 m przy oknie 2,3 × 0,8 m | propozycja bez pomiaru: tyle potrzebuje tułów figury, kiosk ma 2,0 m głębokości |
| bukiet: reputacja u mieszkańców | +2, raz na dobę gry na osobę | +2 to najczęstsza wartość `change_rep("civilians", …)` w ink; limit to propozycja bez pomiaru |
| bukiet: cena | 40 zł | propozycja bez pomiaru: drobny gest, przy limicie raz na dobę nie opłaca się kupować nim reputacji |
| towar serwisu telefonów | istniejące przedmioty jednorazowe z `SHOPS`, bez nowych | przyjęte 22.12: handel z istniejących przedmiotów |

### Test przyjęcia
- **2a:** `alchemia-sellers.test.ts` dostaje listę 9 nowych kluczy: każdy ma `Interactable` z istniejącym węzłem w obu językach, gracz staje w zasięgu rozmowy, a stara figura w tym miejscu zniknęła. Identyfikatory starszych postaci bez zmian. Dziś pada, bo kluczy nie ma. Ziarno 3.
- **2b:** test sesji co godzinę gry przez dobę: w godzinach pracy każde stanowisko ma rozmowę, poza nimi 0. Drugi przypadek: gracz stoi 3 m od straganu o 19:00, sprzedawca zostaje, dopóki gracz nie odejdzie. Ziarna 3 i 7.
- **2c:** promień z oczu gracza 2 m przed oknem trafia w sprzedawcę, zanim trafi w ścianę kiosku; kolizja kiosku (`furniture.ts:179`) bez zmian.
- **2d:** zakup bukietu, wręczenie Umie, reputacja +2, druga próba tego samego dnia bez zmiany.
- **Koszt w każdym etapie:** `alchemia-tpp` do 380 wywołań i 146 siatek oraz `models` do 651 i 222 (`tools/perf-budgets.json`), a limit 320 zapytań na krok w `level-chase-cost.test.ts` bez zmian. Deptak nie ma własnego budżetu, jest tylko ujęciem w `tools/shots/plaza-spots.json`, więc 2a mierzy go przed i po.

### Przypadki brzegowe
- Rozmowa trwa w chwili zamknięcia: sprzedawca zostaje do końca rozmowy i do odejścia gracza.
- Wczytanie zapisu po godzinach obok pustego stanowiska: nikogo nie ma od pierwszej klatki.
- Czekanie i sen przeskakują godziny: stan liczy się z godziny po przeskoku, bez marszu.
- Wrogość mieszkańców: jedno zdanie i koniec, jak w etapie 1. Pad i dotyk bez zmian, bo to ta sama interakcja.

### Zapis i złoty hash
Bez nowej wersji zapisu (na main jest 70): flagi `met_seller_*` i ekwipunek już się zapisują, a obecność wynika z zegara. Złoty hash nie powinien się ruszyć (test liczy małą planszę bez Lublina). Gdyby się ruszył od przyjętego zachowania, obowiązuje zgoda ogólna z 23.12 (`docs/decyzje.md`): ręcznie, po PRZYJĘTE weryfikatora, z opisem w commicie.

### Czego nie wiadomo
- Czy klienci (`DEPTAK_CROWD`, `DEPTAK_NIGHT_CROWD`, `PLAZA_CROWD`) mają znikać razem ze sprzedawcą. Są wypieczeni w siatkę i nie mają godzin, do czasu osób z generatora (ADR-0132, T5). Rozstrzyga autor 2b po pomiarze; propozycja: najpierw tylko klienci wózka.
- Czy wnęka zmieni wygląd kiosków w innych miejscach mapy na gorsze. Rozstrzyga zrzut z galerii rekwizytów w 2c.
- Jak brzmi rozmowa przy wręczeniu bukietu Umie i Hanie. Tekst zatwierdza użytkownik w PR-ze 2d.

## Konsekwencje
- Gracz może zagadać do każdego otwartego sklepu i lady. Teksty są w katalogach ink obu języków, a symulacja trzyma tylko klucze (ADR-0056).
- Ryzyko widocznej zmiany obrazu w odległości 6 m: figura tłumu i model VRM mają ten sam `look`, ale różne generatory wyglądu, więc kolory i sylwetka się różnią. Przy przejściu wzdłuż galerii sprzedawca „wskakuje” w pełną postać. Zbliży je dopiero ADR-0132 (T5).
- Sprzedawcy nie uciekają przed strzelaniną i nie dostają obrażeń, tak jak figury, które zastępują.
- W 40 kartach sklepów (`docs/pomieszczenia/alchemia-shop-*.md`) zmienia się generowany inwentarz (bez figury, mezo o 1 mniej). Inne części kart zostają.

## Dopisek 13.12: sklep jako linia rozmowy
Polecenie użytkownika 13.12: „Z nim zawsze zacznij od rozmowy i niech sklep będzie jako jedna z linii dialogowych. Zastosuj do wszystkich sprzedawców.”
- Interakcja ze sprzedawcą z ladą (Mori, Oyaji, Fumiko; `Interactable.kind` „shop”) otwiera rozmowę z jego węzłem ink, a nie panel sklepu. Zdarzenie `InteractionStarted` zostaje bez zmian (dalej niesie `shopId` i `dialogueId`); zmienia się tylko jego obsługa w aplikacji i komentarz kontraktu.
- Linia sklepu w ink woła funkcję zewnętrzną `open_shop(<shopId>)`. Nie wysyła komendy: narracja oznacza widok rozmowy polem `shop`, a `DialogueController` zamyka rozmowę bez `end-dialogue` i otwiera panel. Interakcja trwa do zamknięcia sklepu, przycisk „Porozmawiaj” w panelu wraca do rozmowy.
- Linia sklepu stoi przed pożegnaniem. Gałęzie fabularne Mori (pobudka, moduł, decyzja aktu, trop Rena) zostają; zwykłe gałęzie kończą się ladą z linią sklepu i wyjścia, gałęzie z modułem i decyzją aktu bez lady. Fumiko przy wrogiej ulicy odmawia, ale sprzedaje „na wynos” na warunkach ADR-0070.
- 44 sprzedawców z tego ADR-u nie ma panelu sklepu, więc ich rozmowy się nie zmieniają. Zapis i złoty hash bez zmian.
