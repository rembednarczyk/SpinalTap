# ADR-0135: Golem v.XIV: nazwa systemu quickhacków i nawiązanie Moriego do Lema

Status: Przyjęty (22.12, zgoda użytkownika na rekomendacje przeglądu ADR-ów; w kodzie jeszcze nic). Propozycja z 20.12 (polecenie użytkownika: „Nowa nazwa naszego systemu quickhacka: Golem v.XIV, zmień również w kodzie np. na golem_14” oraz „Do briefu dodaj jeszcze zmianę tekstów Moriego na początku, niech rzuci jakieś nawiązanie do książki Lema pt. Golem XIV, zróbmy może z tego ADR (dasz mi kilka do wyboru podczas implementacji), na razie nie wrzucamy na górę kolejki”). Kolejka: zwykła, nie pierwsza. Plan: „Dane do budowy (22.12)”.

## Wzorzec
- **Nazwa własna systemu zamiast terminu gatunku**: deck i jego oprogramowanie mają markę w świecie gry, a pojedyncze działania nazywa się od tej marki (jak „Sandevistan” zamiast „spowolnienie czasu”).
- **Zmiana nazwy w zapisie przez migrację** (`packages/persistence/src/migrations.ts`, wzór kroków v26 i v40): stare wartości zamienia krok migracji, test wczytuje stary zapis.
- **Nawiązanie literackie jedną kwestią** (jak odwołania w dialogach ADR-0038): postać mówi o tym mimochodem, bez cytatu z książki i bez wykładu.

## Kontekst
- System hakowania (ADR-0028, w archiwum; skaner, RAM, wgrywanie, efekty, łańcuch ADR-0059, burza ADR-0112) nazywa się w kodzie i w tekstach „quickhack”: 105 plików i 482 linie w `packages` (pomiar 22.12, main b7e719bf), kontrakty core (`QuickhackId`, zdarzenia `QuickhackStarted…Chained`, pole wejścia `quickhack`), klucze i18n `quickhack.*`, rodzaj stylu `"quickhack"` zapisywany w save, `items/loot.ts`, `gameplayFx` kind.
- Mori w przebudzeniu (`packages/narrative/ink/{pl,en}/m3-echo.ink`, `= wake_up`, test `packages/narrative/test/mori-opening.test.ts`) mówi: „Przy okazji masz panel quickhacków…”.
- „Golem XIV” Stanisława Lema (1981): wojskowy superkomputer, który zamiast służyć strategii wygłasza ludziom wykłady o nich samych, a potem milknie. Tekst książki jest chroniony, więc gra nie cytuje, tylko nawiązuje.

## Decyzja
1. **Nazwa dla gracza**: system to „Golem v.XIV” (nagłówek listy w skanerze, opis decku), pojedynczy quickhack to „Golem” w odmianie (PL „Użyj Golema”, „Efekty Golema trwają…”, „+{ram} RAM za Golema”; EN „Use a Golem”, „+{ram} RAM per Golem”). Nazwy pojedynczych działań (Ping, Restart optyki…) bez zmian. Szczegóły w `docs/decyzje.md` „Nazwa systemu quickhacków: Golem v.XIV”. Wpis „słownik gry” z 22.12 („Quickhack” i „netrunner” bez zmian) dotyczy tylko poprawki waluty i felczera (G-2023); „netrunner” zostaje.
2. **Nazwa w kodzie**: `quickhack` → `golem14`, `Quickhack` → `Golem14`, `QUICKHACK` → `GOLEM_14`; klucze i18n i wartości tekstowe `golem_14`; plik `core/src/hacking/quickhacks.ts` → `golem-14.ts`. Kontrakty zmieniają tylko nazwy, nie kształt.
3. **Zapis**: wartości z „quickhack” w zapisie (co najmniej `StyleKind`) przez migrację z wyższym `SAVE_SCHEMA_VERSION` i testem starego zapisu. Migawka zawiera numer wersji, więc podbicie zmienia złoty hash; zgoda użytkownika jest (22.12).
4. **Mori i Lem**: kwestia o panelu quickhacków w `wake_up` (pl i en) mówi o Golemie v.XIV i rzuca jedno nawiązanie do „Golema XIV” Lema (np. że poprzednie trzynaście wersji się nie przyjęło, że tamten Golem też miał służyć wojsku, że ten na razie tylko słucha). Bez cytatu, najwyżej dwa zdania, ton Moriego (sucho, z kpiną). Wariant wybiera użytkownik z listy w „Dane do budowy (22.12)”; pytanie zadaje orkiestrator przed etapem 1, także w trybie nocnym, na prośbę użytkownika.

## Konsekwencje
- Zmiana w kodzie dotyka wielu plików naraz: etap 2 idzie, gdy otwartych gałęzi jest mało, a konflikty rozwiązuje on.
- Stare zapisy wczytują się przez migrację; nowa wersja gry nie czyta zapisu nowszego niż swój (bez zmian).
- Teksty Moriego zmieniają się w pierwszej scenie gry, więc wpis w `changelog.d/`.

## Dane do budowy (22.12)

### Stan na main
- Nazwy „Golem” nie ma w kodzie ani w tekstach. „Quickhack” jest w 105 plikach: core 26, sim 33, ui 17, app 12, engine 9, persistence 5, narrative 3. W `tools` i `e2e` go nie ma.
- Tekst dla gracza to 8 linii w każdym języku i jedna kwestia Moriego: `ui/src/i18n/pl/domain.ts:146,294`, `progression.ts:85,91`, `world.ts:122,266,267,310` oraz `narrative/ink/{pl,en}/m3-echo.ink:101`.
- W zapisie siedzi jedna wartość: `"quickhack"` w `progression.style` (`core/src/progression/style.ts:9`). Identyfikatory działań (`ping`, `reboot_optics`…) nie zawierają tego słowa i zostają.
- Wybór działania to cyfry w skanerze (`engine/src/input/keymap.ts:119-130`). Ustawienia gracza nie znają tej nazwy, więc migracja ustawień odpada.

### Etapy, które zostały
| Etap | Zakres jednego PR-a | Rozmiar | Zależy od | Dotyka plików |
|---|---|---|---|---|
| 1 | teksty pl i en oraz kwestia Moriego; klucze i kod bez zmian | S | nic (wybrana kwestia C) | `ui/src/i18n/{pl,en}/{domain,progression,world}.ts`, `m3-echo.ink` ×2, `mori-opening.test.ts`, `changelog.d/` |
| 2 | nazwa w kodzie skryptem i migracja zapisu | L w liniach, mechaniczny | 1; krok 9 kolejki z przeglądu, gdy otwartych gałęzi jest mało | 105 plików, `quickhacks.ts` → `golem-14.ts`, `persistence/src/migrations.ts`, `save-snapshot.ts:151` |

Razem z etapem 1 idzie ADR-0137 E2: nagłówek okna czekania „Prognoza” zmienia się na „Golem v.XIV”.

### Wartości
| Klucz | Polski | Angielski |
|---|---|---|
| `scan.quickhacks` | Golem v.XIV | Golem v.XIV |
| `scan.storm` | Burza: +{ram} RAM za Golema | Storm: +{ram} RAM per Golem |
| `badge.netrunner.hint` | Golem lub włamanie | Golem or breach |
| `contract.bonus.infiltrate` | Użyj Golema | Use a Golem |
| `perk.net_persistence.desc` | Efekty Golema trwają o 20% dłużej na rangę | Golem effects last 20% longer per rank |
| `perk.net_chain.desc` | Golem przeskakuje też na najbliższy cel tego rodzaju w promieniu 8 m | A Golem also jumps to the nearest target of its kind within 8 m |
| `breach.daemon.icepick.effect` | Golem w tej sieci kosztuje mniej RAM | Golems on this network cost less RAM |
| `cyberware.kumo_cyberdeck.desc` | … szybsze wgrywanie Golema i odnowa RAM; … | … faster Golem uploads and RAM recovery; … |

Odmiana według decyzji użytkownika z 20.12, zdania to propozycja. Wersja zapisu: następna wolna, dziś 70 → 71 (kod). Nazwy w kodzie: `golem14`, `Golem14`, `GOLEM_14`, klucze i wartości `golem_14` (decyzja 20.12).

### Kwestia Moriego: użytkownik wybrał C (22.12)
Miejsce w grze: pierwsza scena, `= wake_up`, zamiast zdania „Przy okazji masz panel quickhacków”. Po wybranym wariancie zostaje dalszy ciąg: „Spojrzysz na kogoś z wszczepami albo na kamerę i zobaczysz, co da się z nimi zrobić. Nie dziękuj, Kaito płaci.”
- **A:** „Przy okazji masz Golema, wersja czternasta. Poprzednie trzynaście się nie przyjęło, więc doceń.” / „You've also got a Golem, version fourteen. The first thirteen didn't take, so be grateful.”
- **B:** „Wgrałem ci Golema v.XIV. Zbudowano go dla wojska, ale wolał myśleć, więc oddali go tanio.” / „I loaded you a Golem v.XIV. They built it for the army, but it preferred to think, so it went cheap.”
- **C (wybrana):** „Masz w głowie Golema v.XIV. Na razie tylko słucha; jak zacznie wykładać o ludzkości, przyjdź, to wyłączę.” / „There's a Golem v.XIV in your head. For now it just listens; if it starts lecturing you on humanity, come back and I'll switch it off.” Najbliżej książki i zostawia miejsce na późniejsze uwagi Golema.

**Wybór użytkownika (22.12):** C.

### Test przyjęcia
- **Etap 1:** test w `packages/ui/test`: żadna wartość katalogów pl i en nie zawiera „quickhack” (bez względu na wielkość liter); dziś pada na 16 liniach. `mori-opening.test.ts`: w przebudzeniu jest „Golem”, nie ma „quickhack”, kolejność zdań jak dotąd, w pogawędce później nazwa nie pada. Nagłówek skanera mieści się w jednej linii przy 667 × 375 (zrzut).
- **Etap 2:** `grep -rniE quickhack packages tools e2e` zwraca tylko krok migracji i jego test. Zapis v70 ze stylem `["smg", "quickhack", "melee"]` wczytuje się jako `["smg", "golem_14", "melee"]`, a doświadczenie i lista trafionych celów są te same; test pada bez kroku migracji. Migawka NPR i budżety bez zmian.

### Przypadki brzegowe
- Zapis zrobiony w trakcie wgrywania działania: `hackId` bez zmian, więc wgrywanie idzie dalej.
- Dotyk i pad: lista w skanerze bez zmian, tylko nagłówek ma 11 znaków, wobec 10 po polsku („Quickhacki”).
- Nagrania i testy z polem wejścia `quickhack` przepisuje ten sam skrypt.

### Zapis i złoty hash
- Etap 1: bez zmian.
- Etap 2: podbicie wersji i nowy hash w `determinism.test.ts` oraz `reinforcement-sidestep.test.ts`. Zgoda użytkownika z 22.12 obejmuje tę zmianę: wpis ręczny, opis w commicie, po PRZYJĘTE weryfikatora. Dowód, że zmienia go tylko wersja: z numerem 70 hash zostaje stary.
- Na najbliższe podbicie wersji czekają też G-1500 (decyzja 18.12) i G-1366 pkt 2. Można je dołączyć do tej samej nowej wersji, żeby nie podbijać jej trzy razy.

### Czego nie wiadomo
- Zgoda na hash obejmuje też G-1500 i G-1366, gdy zmienia go wyłącznie numer wersji zapisu (`docs/decyzje.md`, „Pytania z danych do budowy ADR-ów”).
- Uwagi Golema w skanerze to pomysł bez decyzji, poza etapami (wymagałby pola w zapisie).
