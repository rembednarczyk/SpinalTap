# Uraza gangu na ekranie (ADR-0141, razem z E1)

## Cel dla gracza
Gracz wie, czy Hebi w danej dzielnicy go tolerują, czy atakują, i kiedy im przejdzie. Skutek ugody z Nocnego Trybunału widzi od razu.

## Co już jest w kodzie
Ścieżki od `packages/`.
- Uraza 0–100 i prowokacja na dzielnicę: `core/src/world/territories.ts:47-55`. Hebi trzymają Krakowskie Przedmieście, Stare Miasto i Podzamcze (`:17-38`).
- Próg urazy to 60 (`:73`). Prowokacja daje atak na 6 godzin gry (`:76`). Zabójstwo i ogłuszenie zawsze prowokują, także przy urazie 0 (`sim/src/systems/territory-system.ts:87-93`). Świt o 5:00 zdejmuje 20.
- `gangTolerates(standing, clock, ctx)` (`:147`) zwraca fałsz także w pościgu gangu i przy spalonym przebraniu.
- Tolerują tylko ludzie terytorium i ulicznych przestępstw (`sim/src/systems/ai/ganger-perception.ts:216-229`). Ekipy zleceń Hebi strzelają przy neutralnej reputacji na widok.
- Przy reputacji powyżej 10 Hebi nie zaczynają walki, chyba że trwa ich pościg (`:238-241`). Dziś pościg prowadzi zawsze Tessen (`crime-report.ts:36`).
- `TerritoryCalmed` wychodzi także przy urazie ≥ 60, a świt 60→40 nie wysyła nic (`territory-system.ts:72-84`), więc zdarzenia nie wystarczą.
- Wejście do dzielnicy pokazuje nazwę (`app/src/controllers/hud-sync.ts:274-280`). Karta przestępstwa działa tylko z włączonymi znacznikami (`ui/src/citymap/city-map-panel.tsx:165`).

## Jak działa
Nowa czysta funkcja `gangMood(standing, clock, stance, ctx)` w `core`, sprawdzana od góry:

| Stan | Warunek | `gang_hostile` |
|---|---|---|
| Szukają cię | pościg gangu | według urazy |
| Trzymają się z dala | byłby atak, ale reputacja > 10 | według urazy |
| Atakują | uraza ≥ 60 | tak |
| Wściekli | prowokacja trwa | tak |
| Poznali cię | spalone przebranie Hebi | nie |
| Spokój | reszta | nie |

`gang_hostile` z E1 to `!gangTolerates` z pustym kontekstem: czyta tylko urazę i prowokację, bez reputacji i przebrania. Test E1 z ADR-u (100 daje 60 i wrogość) zostaje bez zmian, także przy reputacji 11.

Liczby urazy nie pokazujemy. Działające przebranie nie zmienia karty, bo po spaleniu stan wraca.

**Koniec ataku** (`gangCalmAt`): pierwszy świt z urazą < 60 albo koniec prowokacji, co później. Do 24 h podajemy godzinę, dalej liczbę świtów.

**Bez darmowej wiedzy.** Karta i „!” są tylko dla dzielnicy, w której stoi gracz, oraz tam, gdzie Hebi mają wpis w `gangStandings`, czyli już się z nimi zetknął. Wpis znika o świcie, gdy uraza spadnie do zera, i karta z nim. Nowego pola w zapisie nie ma.

**Gdzie i kiedy**
1. **Mapa:** przycisk dzielnicy przesuwa widok jak dziś i otwiera kartę: stan, skutek, koniec. „!” na przycisku przy każdym ataku. Działa także z wyłączonymi znacznikami, bo gracz sam ją otwiera. Otwarta jest jedna karta: gangu albo przestępstwa. Przyciski mapy na dotyku rosną z 40 do 44 px.
2. **Wejście:** komunikat z nazwą dostaje drugą linię, gdy to nie spokój.
3. **Zmiana:** jeden komunikat, gdy przez 5 s nie ma walki (`fightOn`) ani rozmowy, tylko w dzielnicy, w której jest gracz. Pokazuje stan końcowy; powrót do poprzedniego nie daje nic. Wyjazd przed upływem 5 s kasuje komunikat, stan powie wejście. Koniec prowokacji po 6 godzinach gry (6 minut) daje jeden.

Na stałe w HUD nic nie przybywa. Wczytanie i nowa gra ustawiają stan bez komunikatu, czekanie przez świt daje jeden.

**Kontrast:** stan mówi słowo i „!”, tekst w `--ink` (7,0:1 na panelu komunikatu nad bielą, obliczone).

**Z E1:** zdarzenie `GangVerdictGiven` daje komunikat po wyroku zawsze. Ugoda nie zdejmuje prowokacji, więc karta może dalej pokazać „wściekli do 9:00”.

## Teksty

| PL | EN |
|---|---|
| Hebi na ulicy: spokój. Za broń ostrzegą, za trupa zaatakują. | Hebi on the street: calm. A gun gets a warning, a body gets a fight. |
| Hebi: wściekli do {time}. Atakują bez ostrzeżenia. | Hebi: furious until {time}. They attack without warning. |
| Hebi: atakują. Odpuszczą o {time}. / Świty do spokoju: {n}. | Hebi: hostile. They ease off at {time}. / Dawns until calm: {n}. |
| Hebi: poznali cię w ich barwach. Atakują. | Hebi: they saw through your disguise. They attack. |
| Hebi: szukają cię. | Hebi: they're hunting you. |
| Hebi: mają żal, ale sami nie zaczną. | Hebi: they hold a grudge, but won't start it. |

Karta postaci mówi dziś „Strzelają bez ostrzeżenia” (`trade.ts:151`). PR 2 zmienia to na „Ekipy ze zleceń strzelają bez ostrzeżenia” / “Their job crews shoot without warning”.

## Zapis i złoty hash
Bez zmian. Uraza jest w zapisie od v48, reszta jest pochodna. `sim` nie woła `gangMood`, a podłoga testowa nie ma dzielnicy. Przebiegu nie robiono.

## Podział na PR-y
0. **Dopisek w ADR-0141, „Dane do budowy”** (dokumenty): `GangVerdictGiven` i definicja `gang_hostile`. Przed budową.
1. **E1 + `gangMood`, `gangCalmAt`** (S+): Core Domain, kontrakty Architekt, komenda Simulation, ink Narrative.
2. **Mapa i wejście** (M): UI (karta, rodzaj komunikatu `gang`, `i18n/{pl,en}/gang.ts`), Infra (`app/src/gang-mood.ts`). Nie obok cichej trasy PR 2 (ten sam panel) ani „Poprzednio” PR 1 (ten sam typ `Toast`).
3. **Zmiana i wyrok** (S): Infra.

## Przyjęcie
- **Core:** uraza 59/60, reputacja 10/11, sekunda przed końcem prowokacji i równo z nim. Koniec: 79 jeden świt, 80 i 99 dwa, 100 trzy; o 3:00 uraza 60 i prowokacja do 9:00 dają 9:00.
- **Zgodność:** uraza 0–100, prowokacja, pościg i przebranie w każdym układzie: przy neutralnej reputacji spokój = `gangTolerates`.
- **Sesja:** 4,9 i 5,1 s po walce; wyjazd w 3. sekundzie zero; świt 60→40 jeden; wczytanie zero; ugoda przy urazie 0 jeden.
- **Wiedza:** nowa gra na Krakowskim: Podzamcze bez karty i „!”.
- **Mutacje:** `>=` na `>` przy 60, pominięta reputacja, pusty kontekst, minimum w końcu ataku, brak ciszy.
- **Zrzuty:** karta i wejście, 667×375 i 800×370, pl i en.

## Ryzyka
- Osiem przycisków po 44 px może na 667 px zejść na kartę; wtedy karta ma dwie linie.

## Krytyka
Wdrożone: usunięty stan „Na granicy”, kontekst w funkcji, „na ulicy” i ekipy zleceń, tabela dla E1, ADR przed budową, wiedza, znaczniki, 44 px, 5 s ciszy. Odrzucone: `gang_hostile` zależne od reputacji, bo zmieniałoby test E1 i dialogi E3.
