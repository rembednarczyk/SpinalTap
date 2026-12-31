# ADR-0140: Smak nie kłamie (cebularz i wspomnienie, którego Kagami nie nagrało)

Status: Przyjęty (22.12). Pomysł i miejsce w kolejce użytkownik przyjął razem z rekomendacjami przeglądu (`docs/decyzje.md`, „Przegląd otwartych ADR-ów”): budowa obok sprzedawców z ADR-0101. **Szkic scen niżej użytkownik zatwierdził 22.12** (`docs/decyzje.md`, „Pytania z danych do budowy ADR-ów”). Dotyczy ADR-0101 (sprzedawcy), ADR-0095 (akt III), ADR-0056 (dwa języki).

## Kontekst
- Seki pyta Moriego, skąd ma wiedzieć, że to jej wspomnienia, a on odpowiada: „Nie masz skąd” (`m3-echo.ink`, `mori.module`). Gra nie daje na to pytanie żadnego zajęcia na ulicy.
- W akcie III dowodem jest Kaplica: zapach wosku, zimny kamień i zdanie „Nikt tego nie nagrał” (`m3-zrodlo.ink`, `recall_chapel`). Kopia od Kagami jest „za dobrze, jak w katalogu” (`m3-lustro.ink`, `recall_mirror`).
- Na deptaku Lubartowskiej stoi wózek z cebularzami (`lubartowska-deptak.food-cart`, `docs/world/lublin-props.todo.json:547`). Ma dwie figury w kolejce i **nikogo za ladą**; przegląd mówił o „figurze bez rozmowy”, ale to klienci.
- Inne cebularze w grze są udawane albo wczorajsze: „z białka grzybowego” w KONBINI (`sellers.ink`, `seller_synth_food`), „wczorajsze” u Sachiko (`m4-ulica.ink`), „z drukarki” w planie ulicy.

## Wzorzec
- **Zmysł jako wyzwalacz pamięci** (magdalenka u Prousta). Różnica: smak nie przywraca sceny, zostawia pytanie. Obrazu gracz nie dostaje.
- **Rekwizyt, na który reagują różne postacie** (warunki na flagach jak w ADR-0101 i ADR-0108). Różnica: jedna flaga, bez zadania, znacznika i nagrody.

## Decyzja
1. **Jedna osoba w mieście piecze prawdziwe cebularze**: Bronka przy wózku na deptaku. Pierwszy kęs jest darmowy, bo ink nie pobiera złotych (`docs/decyzje.md:145`).
2. **Kęs daje wrażenie bez obrazu, głosu, daty i nazwiska.** Tekst nie wspomina matki ani dzieciństwa: pierwszy mówi o nich Kurosawa w akcie II.
3. **Smak daje tylko wątpliwość.** Każda z trzech osób, którym Seki o nim mówi, podważa go inaczej: Mori (mózg dopisuje), Ren (pamięta odwrotnie), Kurosawa (klient dokłada smak sam). Dowód zostaje w Kaplicy, więc akt III się nie zmienia.
4. **Bez wpływu na mechanikę:** żadnego wspomnienia w `MEMORY_CATALOG`, premii, reputacji ani wpływu na zakończenia. Zostaje flaga `taste_cebularz` i po jednej fladze na rozmówcę.
5. **Handel** zostaje według ADR-0101: Bronka nie ma panelu sklepu.

## Szkic scen (zatwierdzony przez użytkownika 22.12)

### Scena 1. Kęs
Miejsce: wózek przy (443,5; 9,4), Lubartowska, deptak obok Alchemii. Godzina: 20:00–10:00. Mówi: Bronka i Seki. Węzeł `bronka`.
Przebieg: powitanie, pytanie o cebulę, kęs, jedna odpowiedź Seki, koniec. Wybór odpowiedzi zmienia tylko następną kwestię.

| Kto | Polski | Angielski |
|---|---|---|
| Bronka | Cebularze. Cebula z ziemi, mąka z worka. Drukarkę mam do etykiet. | Cebularze. Onions from the ground, flour from a sack. The printer's for the labels. |
| Seki (wybór) | Prawdziwa cebula? | Real onions? |
| Bronka | Od szwagra, spod miasta. Masz, pierwszy za darmo. Jedz, póki parzy. | From my brother-in-law, out of town. Here, first one's free. Eat it while it burns. |
| narracja | Cebula jest słodka, mak trzeszczy w zębach, brzeg trochę się przypalił. Zanim przełkniesz, wiesz już, że brzeg zostawia się na koniec. | The onion is sweet, poppy seeds crack between your teeth, the rim is a little burnt. Before you swallow, you already know the rim is saved for last. |
| narracja | Czekasz na obraz. Nie przychodzi. Zostaje smak i pewność, że była wtedy zima. | You wait for a picture. None comes. There's the taste, and the certainty that it was winter. |
| Bronka | Płaczesz? To cebula. | Crying? That's the onion. |
| Seki (wybór 1) | Jadłam to już kiedyś. | I've had this before. |
| Bronka | Pół Lublina jadło. Druga połowa kłamie, że jadła. | Half of Lublin has. The other half lies about it. |
| Seki (wybór 2) | Tak. Cebula. | Yeah. The onion. |
| Bronka | Tak mówią wszyscy, którzy wracają. | That's what they all say, the ones who come back. |

Kolejne wizyty: „Wróciłaś. Każdy wraca. Wczorajsze oddaję do kiosku na górę, tam nie wybrzydzają.” / „You're back. Everyone comes back. Yesterday's go to the kiosk upstairs, they're not picky there.” (łączy się z cebularzami Sachiko). W dzień: „Piec stygnie, ja też. O ósmej wieczorem.” / „The oven's cooling down and so am I. Eight in the evening.” Wroga ulica: „Dla ciebie piec zgasł.” / „For you, the oven's out.”

### Scena 2. Mori
Miejsce: klinika, zwykła lada (`mori.counter`). Godzina: dowolna. Warunek: `taste_cebularz` i `mori_module`, raz. Skutek: flaga `taste_told_mori`, powrót do lady.

| Kto | Polski | Angielski |
|---|---|---|
| Seki (wybór) | Coś mi wróciło. Sam smak, bez obrazu. | Something came back. Just a taste, no picture. |
| Mori (moduł w głowie) | Na skanie moduł ma dwa tory, obraz i dźwięk. Trzeciego nie znalazłem. | On the scan the module has two tracks, picture and sound. I didn't find a third. |
| Mori (moduł sprzedany) | Moduł wyjąłem. Tym razem nie masz na kogo zwalić. | I took the module out. This time you've got nobody to blame. |
| Seki | Czyli to moje. | So it's mine. |
| Mori | Możliwe. Głodny mózg potrafi dopisać całe dzieciństwo do jednego kęsa. Też bym wolał, żeby umiał mniej. | Could be. A hungry brain can write a whole childhood around one bite. I wish it were less talented too. |

### Scena 3. Ren
Miejsce: dach pawilonu Alchemii, pierwsza rozmowa (`ren_odagiri.first_meeting`, wybory przed ofertą). Warunek: `taste_cebularz`.

| Kto | Polski | Angielski |
|---|---|---|
| Seki (wybór) | Cebularz z przypalonym brzegiem. Mówi ci to coś? | A cebularz with a burnt rim. Mean anything to you? |
| Ren | Zjadałaś środek i zostawiałaś mi brzegi. Albo ja tobie. Po dwóch latach już nie wiem. | You ate the middle and left me the rims. Or I left them to you. After two years I can't tell. |
| Seki | Ja pamiętam brzeg na koniec. | I remember the rim, saved for last. |
| Ren | To jedno z nas pamięta źle. Lepiej nie sprawdzajmy które. | Then one of us remembers it wrong. Let's not check which. |

### Scena 4. Kurosawa i lustro
Miejsce: pasaż T0 pod Alchemią (`kurosawa.deal`, pytania przed decyzją), potem `recall_mirror`. Warunek: `taste_cebularz`.

| Kto | Polski | Angielski |
|---|---|---|
| Seki (wybór) | Czy w pełnym zapisie jest smak? | Is there taste in the full recording? |
| Kurosawa | Obraz i dźwięk w najwyższej jakości. Smak klient dokłada sobie sam. Nie mieliśmy reklamacji. | Picture and sound of the highest quality. The taste the client adds himself. We've had no complaints. |
| narracja w `recall_mirror`, po „Matka kroi rybę i nuci” | Ryba nie pachnie. Dopiero teraz to zauważasz. | The fish has no smell. You only notice it now. |

### Zgodność z aktami I–III (sprawdzone w ink)
- **Akt I:** kęs jest możliwy od pierwszej nocy, także przed wspomnieniem walizki. O module Mori mówi dopiero po `mori_module`, stąd warunek sceny 2.
- **Akt II:** scena 3 stoi obok wyborów z `choice_crash` i `choice_case` i niczego nie przesądza. Scena 4 pasuje do „Prawdziwe jest to, co się pamięta”. W `recall_rooftop` dłoń Rena jest „mokra i ciepła”, więc chip przenosi też dotyk albo Seki dokłada go sama. Dlatego tylko Mori mówi o torach i tylko o tym, co widać na skanie.
- **Akt III:** `recall_chapel` bez zmian. Kaplica zostaje jedynym wspomnieniem, o którym narracja mówi „To jest twoje”.
- **Głos postaci:** Mori sucho, krótkie zdania; Ren niepewny; Kurosawa uprzejmy jak w ofercie handlowej.

## Dane do budowy (22.12)

### Stan na main (352110a1)
Nic z tego ADR-u nie jest zrobione. Gotowe są: sprzedawca z rozmową i obrazem z daleka (`content/alchemia/sellers.ts:103`, `standIn`), rozkład dnia z inną rozmową po godzinach (`oyaji_closed`), flagi w ink, wózek z bryłą 1,95 × 0,75 m (`content/lublin/furniture.ts:200`).

### Etapy
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Pliki |
|---|---|---|---|---|
| E1 | Bronka przy wózku, sceny 1 i 2, oba języki | S | etap 2a ADR-0101 (sprzedawcy deptaku z `standIn`); 2b niepotrzebny, bo Bronka nie znika | `ink/{pl,en}/m4-ulica.ink`, `m3-echo.ink`; `narrative-text.ts` (kod `BRONKA`); `i18n/{pl,en}/content.ts`; `content/alchemia/` (postać), `schedules.ts`; karta `alchemia-deptak.md` |
| E2 | Sceny 3 i 4 | S | E1 | `ink/{pl,en}/m3-lustro.ink`, `narrative/test/m3-lustro.test.ts` |

### Wartości
| Co | Ile | Źródło |
|---|---|---|
| Miejsce Bronki | (442,6; 9,5), za wózkiem, przodem do kolejki | propozycja; `spotNear` nie przesuwa punktu (sonda 22.12), dojście i widok do obejrzenia na zrzucie |
| Godziny | 20:00–10:00, w dzień siedzi za wózkiem | propozycja bez pomiaru: gra zaczyna się o 21:00, a godzina gry to minuta (`game-clock.ts:13,21`), więc okienko jest otwarte przez pierwsze 13 minut. Liczby robocze ADR-0101 (kioski 10–19, nocny wózek 20–4) zamykałyby je na początku gry albo w dzień |
| Zasięg rozmowy | 3 m | kod: lady food hallu, ADR-0101 pkt 3 |
| Pełna postać / figura | wejście 6 m, wyjście 8 m | kod: ADR-0101 pkt 5 |
| Koszt pełnej postaci | 30–40 wywołań rysowania z bliska, 0 z daleka | pomiar ADR-0101 z 23.11 |
| Długość kwestii | najwyżej dwa zdania, narracja trzy | propozycja, miara obecnych plików ink |

### Test przyjęcia
- **E1, narracja, pl i en:** pierwsza rozmowa z `bronka` wysyła dokładnie jedną komendę `set-flag taste_cebularz`, druga żadnej; przy `civilians_tier` „hostile” zero komend i zero wyborów. Wybór u Moriego widać tylko przy obu flagach (cztery kombinacje) i znika po użyciu. Przed zmianą test pada, bo węzła `bronka` nie ma.
- **E1, sesja, ziarna 3 i 77:** nowa gra, dojście do wózka, rozmowa, zapis i wczytanie: flaga jest, portfel bez zmian, zadanie główne w tym samym kroku. O 12:00 ta sama postać mówi `bronka_closed`.
- **E2, narracja, pl i en:** wybory u Rena i Kurosawy oraz zdanie w `recall_mirror` są z flagą, a bez niej tekst jest identyczny z dzisiejszym.
- **Strażnik zasady 3 (nie pada przed zmianą):** dla ośmiu kombinacji wyborów aktu I zakończenie jest takie samo z flagą i bez niej; `recall_chapel` nie czyta `taste_*`.

### Przypadki brzegowe
- **Przerwana rozmowa** przed kęsem: `interrupt()` cofa ink i kęs można zjeść od nowa. Po kęsie flaga zostaje.
- **Stary zapis:** Bronka stoi na końcu `GAME_ACTORS`, więc identyfikatory wcześniejszych postaci się nie zmieniają.
- **Zakończenie „kagami” przed kęsem:** Ren znika, scena 3 przepada, reszta działa.
- **Dotyk i pad:** zwykłe okno rozmowy, nic nowego.

### Zapis i złoty hash
Bez nowej wersji zapisu, dochodzą same flagi. Złoty hash nie powinien się zmienić: liczy się na podłodze testowej bez treści Lublina (`determinism.test.ts`). Gdyby się zmienił, obowiązuje zgoda ogólna z 23.12 (`docs/decyzje.md`): ręcznie, po PRZYJĘTE weryfikatora, z opisem w commicie.

### Czego nie wiadomo
- Dwie Bronki: od 28.12 mural na klinice nosi w „Autorach” tytuł „Bronka od szwów” (`credits.ts:174`), a to inna osoba niż sprzedawczyni. Czeka na odpowiedź użytkownika (31.12), przed E1; zalecenie: sprzedawczyni zostaje Bronką, mural dostaje inny tytuł, obraz bez zmian.
- Czy gracz trafia do wózka w pierwszej godzinie: wózek stoi przy drodze do Alchemii, ale test trasy tam nie zagląda. Pomiar po E1 albo gra użytkownika.
- Pochodzenie przepisu (żydowskie piekarnie Starego Miasta) nie jest potwierdzone źródłem, więc w tekście go nie ma. Dopisanie: **użytkownik**, po sprawdzeniu źródła.

## Konsekwencje
- Pytanie z kliniki dostaje zajęcie na ulicy bez nowej mechaniki i prawie bez kosztu rysowania.
- Smak nie ma nagrody ani wpisu w dzienniku, więc część graczy go przeoczy. Tak ma być: to odkrycie, bez znacznika.
- Każda późniejsza scena, w której Kagami podaje smak albo zapach jako nagranie, łamałaby zasadę 3 i wymaga zmiany tego ADR-u.
