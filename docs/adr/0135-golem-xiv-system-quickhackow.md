# ADR-0135: Golem v.XIV: nazwa systemu quickhacków i nawiązanie Moriego do Lema

Status: Proponowany (20.12; polecenie użytkownika: „Nowa nazwa naszego systemu quickhacka: Golem v.XIV, zmień również w kodzie np. na golem_14” oraz „Do briefu dodaj jeszcze zmianę tekstów Moriego na początku, niech rzuci jakieś nawiązanie do książki Lema pt. Golem XIV, zróbmy może z tego ADR (dasz mi kilka do wyboru podczas implementacji), na razie nie wrzucamy na górę kolejki”). Kolejka: zwykła, nie pierwsza.

## Wzorzec
- **Nazwa własna systemu zamiast terminu gatunku**: deck i jego oprogramowanie mają markę w świecie gry, a pojedyncze działania nazywa się od tej marki (jak „Sandevistan” zamiast „spowolnienie czasu”).
- **Zmiana nazwy w zapisie przez migrację** (`packages/persistence/src/migrations.ts`, wzór kroków v26 i v40): stare wartości zamienia krok migracji, test wczytuje stary zapis.
- **Nawiązanie literackie jedną kwestią** (jak odwołania w dialogach ADR-0038): postać mówi o tym mimochodem, bez cytatu z książki i bez wykładu.

## Kontekst
- System hakowania (ADR-0028, w archiwum; skaner, RAM, wgrywanie, efekty, łańcuch ADR-0059, burza ADR-0112) nazywa się w kodzie i w tekstach „quickhack”: ok. 121 plików, 433 linie w .ts, kontrakty core (`QuickhackId`, zdarzenia `QuickhackStarted…Chained`, pole wejścia `quickhack`), klucze i18n `quickhack.*`, rodzaj stylu `"quickhack"` zapisywany w save, `items/loot.ts`, `gameplayFx` kind.
- Mori w przebudzeniu (`packages/narrative/ink/{pl,en}/m3-echo.ink`, `= wake_up`, test `packages/narrative/test/mori-opening.test.ts`) mówi: „Przy okazji masz panel quickhacków…”.
- „Golem XIV” Stanisława Lema (1981): wojskowy superkomputer, który zamiast służyć strategii wygłasza ludziom wykłady o nich samych, a potem milknie. Tekst książki jest chroniony, więc gra nie cytuje, tylko nawiązuje.

## Decyzja
1. **Nazwa dla gracza**: system to „Golem v.XIV” (nagłówek listy w skanerze, opis decku), pojedynczy quickhack to „Golem” w odmianie (PL „Użyj Golema”, „Efekty Golema trwają…”, „+{ram} RAM za Golema”; EN „Use a Golem”, „+{ram} RAM per Golem”). Nazwy pojedynczych działań (Ping, Restart optyki…) bez zmian. Szczegóły w `docs/decyzje.md` „Nazwa systemu quickhacków: Golem v.XIV”.
2. **Nazwa w kodzie**: `quickhack` → `golem14`, `Quickhack` → `Golem14`, `QUICKHACK` → `GOLEM_14`; klucze i18n i wartości tekstowe `golem_14`; plik `core/src/hacking/quickhacks.ts` → `golem-14.ts`. Kontrakty zmieniają tylko nazwy, nie kształt.
3. **Zapis**: wartości z „quickhack” w zapisie (co najmniej `StyleKind`) przez migrację z wyższym `SAVE_SCHEMA_VERSION` i testem starego zapisu. Złoty hash bez zmian.
4. **Mori i Lem**: kwestia o panelu quickhacków w `wake_up` (pl i en) mówi o Golemie v.XIV i rzuca jedno nawiązanie do „Golema XIV” Lema (np. że poprzednie trzynaście wersji się nie przyjęło, że tamten Golem też miał służyć wojsku, że ten na razie tylko słucha). Bez cytatu, najwyżej dwa zdania, ton Moriego (sucho, z kpiną). Wariant wybiera użytkownik: wykonawca etapu 2 przygotowuje 3–4 warianty pl z odpowiednikami en, orkiestrator daje je użytkownikowi do wyboru (pytanie także w trybie nocnym, na prośbę użytkownika).

## Etapy
- **E1 Zmiana nazwy** (core, sim, persistence, ui, app, engine, docs): pkt 1–3. Dowód: `grep -rniE quickhack packages tools e2e` zwraca tylko krok migracji i jego test; test migracji pada bez kroku; złoty hash i migawka NPR bez zmian; bramki.
- **E2 Mori** (narrative, i18n): pkt 4. Warianty do wyboru, potem wybrany tekst w ink pl i en, test `mori-opening` sprawdza nową kwestię (nazwa „Golem v.XIV” w przebudzeniu, brak słowa „quickhack”).

## Konsekwencje
- Zmiana dotyka wielu plików naraz: E1 idzie, gdy otwarte PR-y w tych plikach są scalone albo z rozwiązaniem konfliktów po stronie E1.
- Stare zapisy wczytują się przez migrację; nowa wersja gry nie czyta zapisu nowszego niż swój (bez zmian).
- Teksty Moriego zmieniają się w pierwszej scenie gry, więc wpis w `changelog.d/`.

## Nie sprawdzono
- Jak brzmi „Golem” w każdej odmianie w HUD-zie przy wąskim ekranie (długość „Golem v.XIV” w nagłówku skanera).
