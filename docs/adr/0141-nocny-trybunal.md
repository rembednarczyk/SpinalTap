# ADR-0141: Nocny Trybunał (sąd w maskach i uraza gangu z rozmowy)

Status: Przyjęty (22.12). Pomysł i miejsce w kolejce użytkownik przyjął razem z rekomendacjami przeglądu (`docs/decyzje.md`, „Przegląd otwartych ADR-ów”): na końcu, a przed nim etap E1, zmiana urazy gangu z rozmowy. **Szkic scen niżej użytkownik zatwierdził 22.12** (`docs/decyzje.md`, „Pytania z danych do budowy ADR-ów”). Dotyczy ADR-0091 (uraza), ADR-0108 (zadania poboczne), ADR-0101 (rozmowy), ADR-0062 etap 4 (bryła Trybunału), ADR-0076 (dodatki modeli).

## Kontekst
- Legenda o czarciej łapie: ludzki sąd odmówił racji wdowie, w nocy diabły wydały sprawiedliwy wyrok, a na stole został wypalony ślad łapy. Karta `docs/lokacje/rynek.md` już ją zna.
- W grze jest wdowa z takim sporem. Akane płaci Hebi dług zmarłego męża: pożyczył trzysta, po roku spłat jest tysiąc (`enc-targ.ink`, `enc_targ_debt`). Sprawa nie ma dziś ciągu dalszego.
- Hideo mówi przy SAKE: „Trybunał po drugiej stronie Rynku też nie pyta” (`m4-ulica.ink`). To gotowy zaczep.
- Uraza Hebi (0–100, osobno na dzielnicę) rośnie po zabiciu, ogłuszeniu i udaremnieniu przestępstwa. Spada o świcie i po pomocy gangowi (`core/src/world/territories.ts:71-99`). Rozmowa nie umie jej zmienić.

## Wzorzec
- **Sąd poza prawem jako miejsce rozliczenia frakcji** (Tyranny, Paradise Killer). Różnica: jedna sprawa z legendy miasta, bez śledztwa i punktów dowodów.
- **Command**: ink wysyła komendę, regułę liczby trzyma `core`, jak przy `assist_crime` (ADR-0091, etap 5c). Różnica: ink podaje dzielnicę i rodzaj wyroku, nigdy liczbę.
- **Znaczący wybór** (Sid Meier, GDC 2012): każdy wyrok coś daje i coś zabiera.

## Decyzja
1. **Uraza z rozmowy (E1).** Komenda `gang-verdict { faction, district, verdict }` i funkcja ink `gang_verdict(faction, district, verdict)`. Wyrok `settled` obniża urazę, `condemned` podnosi. Nieznana frakcja, dzielnica albo wyrok to błąd, jak w `change_rep`. Prowokacja i ostrzeżenie zostają bez zmian. Druga funkcja, tylko do odczytu: `gang_hostile(faction, district)`, czyli `!gangTolerates` z pustym kontekstem (uraza i prowokacja, bez reputacji i przebrania). Wyrok wysyła zdarzenie `GangVerdictGiven`, które pokazuje komunikat.
2. **Dlaczego nie nagroda zadania** (`QuestReward`): „Dług Oyajiego” i późniejsze sprawy potrzebują też odczytu urazy w środku rozmowy, a sprawa może nie być zadaniem.
3. **Sąd stoi na zewnątrz**, przy południowo-zachodniej ścianie Trybunału, od strony SAKE. Bez wnętrza i bez wycinania bryły. Zastępuje to pomysł arbitra AI w sali Trybunału z `docs/plany/wnetrza-zabytkow.md` §4.3.
4. **Obsada:** Sędzia i Pisarz w maskach, Akane, Poborca Hebi. Kim są ludzie w maskach, gra nie mówi.
5. **Jedna sprawa: Akane przeciw Hebi**, zadanie poboczne `sq_night_court`. Wyrok dotyczy urazy w dzielnicy `targ` (Podzamcze), bo tam Hebi ściągają dług.
6. **Pieniądze Seki** nie biorą udziału: ink nie pobiera złotych (`docs/decyzje.md:145`).
7. **Uraza na ekranie** (użytkownik, 23.12): gracz widzi na ekranie urazę gangu w dzielnicy. Według projektu: na mapie, przy wejściu i po zmianie stanu. Projekt: `docs/plany/pomysly-23-12/uraza.md` (etapy E1, E4, E5).

## Szkic scen (zatwierdzony przez użytkownika 22.12)

### Scena 0. Zaczep przy SAKE
Miejsce: Rynek, SAKE. Godzina: 23:00–2:00 (potem Hideo wraca na Bramową). Mówią: Seki, Hideo. Bez skutku.

| Kto | Polski | Angielski |
|---|---|---|
| Seki (wybór) | Kto siedzi pod Trybunałem? | Who's sitting outside the Trybunał? |
| Hideo | Nikt. Dwie maski z jarmarku i stół z drzwi. Wczoraj skazali mojego kierownika, zaocznie. Pierwszy raz od roku spałem. | Nobody. Two carnival masks and a table made from a door. Yesterday they convicted my manager, in absentia. First time I've slept in a year. |

### Scena 1. Rozprawa
Miejsce: ściana Trybunału przy (575; −74). Godzina: 23:00–4:00. Mówią: Sędzia, Akane, Poborca, Seki. Warunek: `reported_back`.

| Kto | Polski | Angielski |
|---|---|---|
| narracja | Drzwi położone na dwóch skrzynkach robią za stół. W blacie ktoś wypalił ślad łapy. Lutownicą, sądząc po zapachu. | A door laid across two crates makes a table. Someone has burnt a paw print into it. With a soldering iron, by the smell. |
| Sędzia | Sąd nocny. Dzienny jeszcze liczy, komu ile się należy. | Night court. The day one is still counting who's owed what. |
| Akane | Mąż pożyczył od Hebi trzysta. Nie żyje od roku. Płacę i jestem winna tysiąc. | My husband borrowed three hundred from the Hebi. He's been dead a year. I keep paying and I owe a thousand. |
| Akane (po `enc_targ_debt_scared` albo `_delayed`) | Ją znam. Raz już przy tym stała. | I know her. She's stood by for this once before. |
| Poborca | Tak liczy tablet. Ja go tylko noszę. | That's the tablet's math. I just carry it. |
| Sędzia | Tablet nie zeznaje. Kto ma papier? | The tablet can't testify. Who's got paper? |
| Akane | Oyaji z Alchemii trzyma każdy kwit od Hebi. Tylko że on do sądu nie przyjdzie. | Oyaji at Alchemia keeps every receipt the Hebi ever gave him. But he won't come to a court. |
| Seki (wybór: start zadania) | Pójdę po ten papier. | I'll go and get that paper. |
| Sędzia | Stragan otwiera o ósmej, my o jedenastej. Zdążysz się wyspać. | The stall opens at eight, we open at eleven. You'll even get some sleep. |
| Seki (wybór: odejście) | Nie moja sprawa. | Not my case. |
| Sędzia | Dzienny sąd mówi to samo, tylko drożej. | The day court says the same, it just charges more. |

### Scena 2. Kwit
Miejsce: stoisko Oyajiego, food hall Alchemii. Godzina: 8:00–22:00. Skutek: flaga `court_receipts`. Przy wrogiej ulicy Oyaji odmawia i zostaje tylko wyrok bez papieru.

| Kto | Polski | Angielski |
|---|---|---|
| Seki (wybór) | Potrzebuję twoich kwitów od Hebi. Dla wdowy, na nocny sąd. | I need your receipts from the Hebi. For a widow, for the night court. |
| Oyaji | Tyle lat płacę i pierwszy raz ktoś chce to czytać. | All these years I've been paying, and it's the first time anyone wants to read them. |
| Oyaji | Weź ten. Zmarł stary Kudela od ryb, a Kenji przekreślił jego dług i podpisał. Dług umiera z dłużnikiem, tak napisał. | Take this one. Old Kudela, the fish man, died, and Kenji crossed out his debt and signed it. The debt dies with the debtor, that's what he wrote. |
| Oyaji | Mojego imienia tam nie czytaj. | Don't read my name out there. |
| Oyaji (wroga ulica) | Tobie nie dam nawet paragonu. | You're not getting so much as a sales slip from me. |

### Scena 3. Wyrok
Miejsce i godzina jak w scenie 1. Wybory 1 i 2 wymagają `court_receipts`, wybór 3 nie wymaga niczego. „Jeszcze nie” zostawia sprawę na następną noc.

| Wybór Seki | Polski | Angielski | Skutek |
|---|---|---|---|
| 1. Prawo | Dług umiera z dłużnikiem. Tu jest podpis Kenjiego. | The debt dies with the debtor. That's Kenji's signature. | `court_free`: Akane wolna; ulica +10, Hebi −5, uraza bez zmian |
| Poborca | To jego pismo. Nikt mi nie mówił, że on umie skreślać. | That's his hand. Nobody told me he knew how to cross things out. | |
| Akane | Rok. Cały rok nosiłam im te monety. | A year. A whole year I carried them those coins. | |
| 2. Ugoda | Oddam wam ten kwit. W zamian Podzamcze zapomina moją twarz. | You get the receipt. In return Podzamcze forgets my face. | `court_settled`: uraza w `targ` −40, Hebi +5, ulica −10; Akane płaci dalej |
| Poborca | Kenji lubi czyste szuflady. Umowa. | Kenji likes his drawers tidy. Deal. | |
| Sędzia | Sąd zapisuje ugodę. Myśli o niej swoje, ale zapisuje. | The court records the settlement. It has its own opinion, but it records it. | |
| 3. Na siebie | Dopiszcie ten dług mnie. | Put the debt on me. | `court_burden`: Akane wolna; uraza w `targ` +20, ulica +5 |
| Poborca | {alias}. Dopisane. Od ciebie odbierzemy inaczej. | {alias}. It's down. From you we'll collect some other way. | |
| Akane | Nie prosiłam cię o to. | I didn't ask you to. | |
| Sędzia (po każdym wyroku) | Pisarz, przypal. | Clerk, burn it in. | na blacie przybywa kreska obok łapy (narracja) |

Potem: Akane i Poborca schodzą z placu, gdy gracz ich nie widzi. Sędzia mówi: „Wokanda pusta. Ciesz się, to rzadkość.” / „The docket's empty. Enjoy it, it's rare.” W dzień w piwnicy: „Sąd śpi. Po jedenastej.” / „The court's asleep. After eleven.”

### Zgodność z aktami I–III (sprawdzone w ink)
- **Akt I:** scena 1 dopiero po pierwszej wypłacie od Kaito, więc nie miesza się z prologiem.
- **Akt II i III:** sąd nie mówi o Kagami, archiwum ani wspomnieniach i nie ustawia `choice_*`. Wyrok 2 pogarsza stosunek ulicy, więc może wyłączyć pomoc Oyajiego i Ume; tak działa już każda utrata reputacji.
- **„Wierni hologramu”:** Hideo zostaje przy SAKE i nie zasiada w sądzie, bo to zadanie potrzebuje go tam po zmroku.
- **„Dług Oyajiego”** (plan, niezrobiony): Oyaji daje jeden kwit i nie skarży Hebi, więc tamto zadanie zostaje możliwe.
- **Głos postaci:** Akane rzeczowo i gorzko, Poborca zasłania się tabletem (jak w `enc_targ_debt`), Oyaji mrukliwie, Hideo z rezygnacją.

## Dane do budowy (22.12)

### Stan na main (352110a1)
Nic z tego ADR-u nie jest zrobione. Gotowe są: uraza w zapisie od v48 (`gangStandings`), `grudgeAfter` z przyczynami (`territories.ts:111`), próg wrogości 60, zadania z „albo” i nagrodą z warunkiem (`quest-graph.ts`), rozkłady z inną rozmową po godzinach, wygląd i klucz `akane`. Zmian urazy nie pokazuje dziś ani HUD, ani mapa.

### Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Pliki |
|---|---|---|---|---|
| E1 | `gang-verdict`, `gang_verdict()`, `gang_hostile()`, zdarzenie `GangVerdictGiven`, funkcje `gangMood` i `gangCalmAt`; bez treści w grze | S | nic | `core/src/world/territories.ts`, `commands/game-command.ts`; `sim/src/world/{story-commands,command-table}.ts`; `narrative-runtime.ts`; `EXTERNAL` w `ink/{pl,en}/m0.ink`; lista funkcji w `phone.test.ts` |
| E2 | Sędzia i Pisarz na placu: stół, maska z rogami jako dodatek modelu, rozkład, rozmowa bez sprawy, scena 0 | M | ADR-0062 T1 (przebudowa Trybunału, czeka na zdjęcia czterech ścian), przegląd kuratora | `content/night-court.ts` (nowy), `schedules.ts`, `ports/cast.ts`, `content/cast.ts`, `manifest.json`, `model-accessories.ts`, `rynek-detail.ts`, karta `rynek.md`, `ink/*/sq-night-court.ink` (nowy) |
| E3 | Sprawa Akane: zadanie, sceny 1–3, Akane i Poborca | M | E1, E2 | `side-quests.ts`, `night-court.ts`, `sq-night-court.ink`, `m4-oyaji.ink`, `narrative-text.ts`, `i18n/{pl,en}` |
| E4 | Uraza na mapie (karta dzielnicy) i w komunikacie przy wejściu | M | E1; nie obok cichej trasy (ADR-0106 E7) ani „Poprzednio” (ADR-0057 E3) | `city-map-panel.tsx`, nowe `i18n/{pl,en}/gang.ts` i `app/src/gang-mood.ts` |
| E5 | Komunikat po zmianie stanu i po wyroku | S | E4 | `app/src/gang-mood.ts` |

### Wartości
| Co | Ile | Źródło |
|---|---|---|
| `settled` | −40 | propozycja bez pomiaru: tyle co dwa świty (`dawnRelief` 20), cztery razy więcej niż pomoc gangowi (−10) |
| `condemned` | +20 | propozycja bez pomiaru: tyle co jeden zabity (`GRUDGE_STEP.kill`) |
| Reputacja w wyrokach | ulica +10, −10, +5; Hebi −5, +5 | propozycja; skala z „Wiernych hologramu” (`side-quests.ts:89-95`) |
| Doświadczenie | 300 za zadanie, 100 za kwit, 250 za wyrok | propozycja na wzór „Wiernych hologramu” |
| Godziny | 23:00–4:00, czyli 5 minut gry | przegląd („po 23:00”); koniec to propozycja: godzinę przed świtem o 5:00 |
| Miejsca | Sędzia (575,2; −73,9), Pisarz (577,8; −75,4), Akane (573,6; −76,6), Poborca (572,6; −72,4) | propozycja; punkty wolne według `spotNear`, 0 miejsc tłumu w 9 m, 17–20 m do SAKE, ponad 10 m do pętli patrolu (sonda i obliczenie 22.12) |
| W dzień | loch Trasy (579; −60,3), wyjście drzwiami Trasy, wymarsz ok. 22:00 | propozycja: ok. 60 m drogi po 1,2 m/s to 50 minut gry (obliczone); dokładną porę ustala test |
| Koszt rysowania | 4 pełne postacie, 120–160 wywołań | obliczone z 30–40 na postać (ADR-0101); powyżej budżetu sceny pełna postać tylko z bliska, jak u sprzedawców |

### Test przyjęcia
- **E1, core:** `settled` z 99 daje 59 i gang ją toleruje, ze 100 daje 60 i jest wrogi; `condemned` z 39 daje 59, z 40 daje 60; wynik zostaje w 0–100. Inne dzielnice i `provokedUntil` bez zmian. **Sim, ziarna 1–3:** komenda przy grupie `ruska-market` zmienia jej zachowanie w następnym kroku. **Narracja:** pl i en wysyłają tę samą komendę, a literówka w dzielnicy rzuca błąd. Przed zmianą testy padają (brak komendy).
- **E2:** co 10 minut gry przez dobę: od 23:00 do 4:00 obie postacie stoją do 0,5 m od swoich miejsc, od 6:00 do 21:00 są w lochu; droga nie przecina ścian. Przed prologiem nie ma nikogo. Zrzut nocny z obu kamer obejrzany, scena w budżecie `npr-perf`.
- **E4, E5:** sekcja „Przyjęcie” w `uraza.md`.
- **E3, sesja, ziarna 3 i 77:** trzy wyroki kończą zadanie, każdy z dokładnie swoimi skutkami z tabeli; bez kwitu są tylko wybory 3 i „jeszcze nie”; zapis i wczytanie między sceną 1 a 3 daje ten sam wynik.

### Przypadki brzegowe
- **Uraza na Rynku ≥ 60:** patrol atakuje Seki obok sądu, więc do sprawy trzeba dojść cicho albo odczekać świt. Sąd tego w E3 nie zmienia.
- **Ugoda przy urazie 0:** uraza zostaje 0, gracz traci na ulicy i zyskuje tylko +5 u Hebi. Wybór zostaje dostępny.
- **Kwit bez rozmowy z Akane:** wybór u Oyajiego pojawia się dopiero po starcie zadania.
- **Sędzia, Pisarz, Akane albo Poborca zabici:** wyrok jest niemożliwy, a graf zadań nie zna porażki (`quest-graph.ts`), więc wpis zostałby w dzienniku na zawsze. E3 dodaje zakończenie flagą `court_closed` bez nagród, podnoszoną przez śmierć którejś z tych osób.
- **Dwie Akane:** spotkanie `targ_debt` (12:00–20:00, przy dworcu) i postać w lochu dzieli ponad 400 m, więc nigdy nie widać ich naraz. Test ma tego pilnować.
- **Czekanie i wczytanie o 4:00 w trakcie rozmowy:** rozmowa trwa do końca, rozkład rusza po niej.
- **Dotyk i pad:** zwykłe okno rozmowy.

### Zapis i złoty hash
Uraza, flagi i zadania są już w zapisie, wersja zostaje. Złoty hash nie powinien się zmienić, bo podłoga testowa nie ma dzielnicy i nie wysyła tej komendy. Gdyby się zmienił, obowiązuje zgoda ogólna z 23.12 (`docs/decyzje.md`): ręcznie, po PRZYJĘTE weryfikatora, z opisem w commicie.

### Czego nie wiadomo
- Kolejność wobec „Długu Oyajiego”, „Piosenki z piwnic” i pozostałych zadań.
- Czy −40 coś znaczy: dobę czekania gracz ma za darmo i zdejmuje ona 20. Jeśli po grze ugoda okaże się bez wagi, wyrok powinien dać coś, czego czekanie nie da, na przykład spokój z Hebi przez trzy noce. **Pomiar po E3, decyzja użytkownika.**
- Wygląd miejsca (stragan (575,4; −81,8) i lampa na ścianie blisko stołu), zgodność z przebudową bryły w ADR-0062 etap 4: **kurator**.
- Rok i szczegóły legendy (przegląd podaje 1637 za lublin.eu): źródła nie otwarto ponownie, więc w tekście nie ma daty.

## Konsekwencje
- Rozmowa może zmienić stosunek gangu, z czego skorzysta też „Dług Oyajiego”.
- Ink nie zna liczb urazy: strojenie zostaje w jednym miejscu w `core`.
- Rynek dostaje powód, żeby wracać nocą, ale na razie tylko na jedną sprawę. Stały sąd z kolejnymi sprawami wymaga nowej decyzji.
