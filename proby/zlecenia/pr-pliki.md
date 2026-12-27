Naprawia: G-2129, G-2130

Jedno zerwane pobranie nie zostawia już na całą sesję figur zastępczych zamiast obsady, syntezy zamiast nagrań, aut bez zbliżeń, szarych tekstur detalu ani miasta bez aut. Plik, którego nie dowiozło połączenie, jest pobierany ponownie.

## Wspólna zasada
Jeden zegar ponowień dla wszystkich plików: `FileRetries` (`engine/src/file-retry.ts`, dawne `ModelRetries`), 5, 10, 20, 40, potem co 60 s, na czasie klatek; dźwięk ma własny egzemplarz na czasie swojego kontekstu. Gra i podgląd w menu mają wspólny zegar silnika. Plik, na który czeka kilku czytelników, idzie jednym pobraniem dla wszystkich (`ModelBytes`): kurtka w grze i w podglądzie menu, zbliżenie Kozioła jako rekwizyt miasta i jako zbliżenie auta.

- **Pytane ponownie:** zerwane połączenie, ucięta odpowiedź, błąd serwera (5xx, 408, 429).
- **Pytane raz:** brak pliku (404) i plik nie do odczytania (zepsuty JSON, nieznany kodek).
- **Wyjątek:** modele, ubrania i tekstury detalu nie rozróżniają powodu, więc brakujący plik jest pytany dalej, po 5, 10, 20 i 40 s, potem najwyżej raz na minutę. Poza zegarem pyta tylko nowa postać i nowa broń w dłoni: o własny plik od razu, jak od #2122.

## G-2129: spis modeli
Gra startuje od razu bez spisu, jak dotąd. Gdy spis przyjdzie, Seki, postacie w kadrze, nowe postacie i podgląd w menu ubierają się tą samą drogą co przy spisie na czas. Reszta modeli zaczyna się wtedy od razu wczytywać w tle, a nie dopiero po następnym ekranie ładowania.

## G-2130: pozostałe pliki
| plik | po awarii | wraca |
|---|---|---|
| nagrania i kwestie (`audio/samples.ts`) | synteza albo sam napis | przy następnej prośbie po zegarze |
| zbliżenia aut (`vehicle-closeup-files.ts`) | wersja „near” | przy następnej prośbie po zegarze; zasada z #1347 stoi |
| tekstury detalu (`detail-textures.ts`) | szara 1×1 | przez `onSwap`; nieudana jest zwalniana |
| kurtka (`garment-wear.ts`), broń w podglądzie menu | bez kurtki, broń zastępcza | same, po zegarze; #2122 ich nie naprawił |
| elementy miasta (`city-kit-loader.ts`) | bez `city-kit.glb` nie widać aut ani dronów; bez pliku rekwizytów brakuje tego, co w nim jest | **dopiero na następnym ekranie ładowania** |

**Miasto wraca tylko za ekranem ładowania** (nowa gra, wczytanie zapisu). Przebudowa w trakcie gry to jedna klatka 0,72 do 0,87 s (NullEngine, komputer, bez GPU), głównie modele aut i komórki miasta; na telefonie dłużej. Plik jest pobierany w tle, a ekran ładowania nie czeka na próbę w drodze.

## Dowód
- `pnpm dowod`: 64 testy w 7 plikach przechodzą ze zmianą; bez niej każdy z 7 plików pada, razem 46 testów. Pozostałe 18 opisuje zachowanie, które się nie zmienia (np. 404 pytane raz).
- Jedna prośba naraz, plik niedostępny na stałe: kurtka w grze i w menu oraz Kozioł przy kamerze na całym rendererze są pytane w s 0, 5, 15, 35, 75 i 135, nigdy dwa razy naraz.
- Mutacje na GitHubie: 72 z 72 padają (`docs/mutacje/pliki-po-awarii.json` i progi zegara w dół i w górę), lista z #2122: 35 z 35.
- `pnpm gates` po scaleniu main z #2124: 0 z 7 padło. Złote hashe, zapis i budżety bez zmian.
- Przeglądarka (Chromium, renderowanie programowe): start z odciętym spisem, 0 ubranych postaci; po powrocie sieci 12 ubranych, z Seki i podglądem w menu, przy czwartym pytaniu. **Ta próba była przed scaleniem main z #2123 i #2124 oraz przed wspólnym pobieraniem; później jej nie powtórzono.**

## Zmiana bez awarii
Gdy gra i podgląd w menu wczytują kurtkę w tej samej chwili, plik jest pobierany raz, a nie dwa razy. Pozostałe prośby o pliki są te same co dotąd.

## Niesprawdzone
- Prawdziwy telefon i prawdziwe zerwanie sieci (w przeglądarce odcięty był tylko spis).
- W przeglądarce: dźwięk, auta, tekstury, ubrania, broń w menu i miasto; mają testy na NullEngine i zastępczym kontekście dźwięku.
- Żądanie, które nigdy nie odpowie, nie jest przerywane (poza modelami i ubraniami, które mają limit).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
