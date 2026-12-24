## Próba wykonalności tłumu z generatora za `?tlum=proba` (T0)

Narzędzie pomiaru dla dewelopera, nie funkcja gry: stałe miejsce na Rynku o 20:00, 46 albo 128 różnych osób zastępczych z kreską i cieniem, napis z pomiarem i przyciskiem „kopiuj wynik”. Ma odpowiedzieć na telefonie użytkownika, czy taki tłum mieści się w 30 klatkach na sekundę i w pamięci, zanim powstanie biblioteka części. Pomiaru na telefonie jeszcze nie ma.

**Bez parametru gra jest ta sama.** Klatka `?reference` identyczna co do bajtu z bazą, `phone-low` 199 wywołań, 133 siatki i 1 399 126 trójkątów przed i po. Symulacja, zapis, złoty hash, migawki i budżety nietknięte.

### Co jest w środku
- `packages/engine/src/renderer/trial/`: szkielet z jedną teksturą macierzy (`MatrixSkeleton`), trzy siatki niezależnie od liczby osób, każda osoba ma własną kopię wierzchołków, cztery wersje według wysokości na ekranie.
- `packages/app/src/crowd-trial.ts` i `crowd-trial-panel.ts`: start próby i napis. Zapisy próby idą do pamięci, nie na zapisy gracza.
- `tools/crowd_trial.py` robi plik osób (1,5 MB), wczytywany tylko z parametrem.

### Liczby z maszyny bez karty graficznej (wszystkie przebiegi, 1280×720, `high`)
| Wariant | Wywołania tłumu | Trójkąty tłumu | Bufory + tekstury |
|---|---|---|---|
| dzisiejszy tłum | 4 | 98 tys. | bez pomiaru |
| 46 osób | 12 | 460 tys. | 15,9 + 10,8 MiB |
| 128 osób | 12 | 1346 tys. | 38,1 + 10,9 MiB |
| 46 bez cienia i obrysu | 6 | 194 tys. | 15,9 + 10,8 MiB |
| `low`, 5 osób | 8 | 128 tys. | 4,9 + 10,7 MiB |

Czasów z tej maszyny nie podaję, bo nic nie mówią o telefonie.

### Co już wiadomo wobec progów
- Wywołania 12: „do poprawy” (dobrze do 10).
- Bufory i atlas przy 128 osobach 49,0 MiB: „do poprawy” (dobrze do 40).
- `low`: 128 tys. trójkątów na 5 osób: „źle” (granica 80 tys.).
- Cała obsada 299,0 MiB (ADR-0076) i atlas 10,7 MiB nie mieszczą się w limicie 300 MiB. Z obsadą w KTX2 (ok. 75 MiB, osobna próba) byłoby ok. 86 MiB.

### Po uwagach weryfikatora
- Czas procesora na tłum to średnia, mediana, p95 i max z okna 30 s co klatki, tego samego co klatka. Wcześniej była to jedna przypadkowa klatka.
- Średnia jest też w wierszu klatki, bo ekran 60 Hz trzyma medianę na 16,7 albo 33,3 ms.
- Gdy schowek odmówi, zaznaczony wiersz zostaje do następnego stuknięcia. Wcześniej znikał po 0,5 s.
- Testy pilnują kosztu: osobna kopia wierzchołków każdej z 128 osób, kości osób L0, dolna granica buforów, wywołania i trójkąty z cieniem.
- `CrowdTrial.dispose()` zwalnia też atlas i oba materiały.

### Czego próba nie robi (świadomie)
- Gra nie woła `dispose()` i nie zdejmuje obserwatorów klatki ani odświeżania napisu: próba powstaje raz na wczytanie strony, a wariant zmienia adres. Domknąć przed T1.
- Osoby chodzą na stałej wysokości, więc na pochyłym placu 40 ze 128 wisi albo tonie ponad 5 cm (najwięcej 13 cm). Kosztu to nie zmienia; w T1 wysokość daje symulacja.
- W poziomie napis zasłania środek ekranu. Do oceny wyglądu są adresy bez `panel`.
- Wygląd osób jest zastępczy: dwa stroje, twarze wypalone w dzień do bieli, włosy jak czepek, w nocnym cieniu placu osoby słabo czytelne.

### Sprawdzone
- Bramki autora: 6 z 7 w pełnym biegu (typecheck, lint, depcheck, code-health, hashe, build). W testach powiązanych `barrier-blocks-fixed` przekroczył limit 20 s przy obciążonej maszynie (253 z 254 zielone). Powtórzony krok testów powiązanych jest zielony, a ten test trwał 1,7 s. Hashe bez zmian.
- Mutacje `docs/mutacje/tlum-t0.json` z automatycznymi progami: 52 z 52 zgodne z oczekiwaniem, w tym trzy weryfikatora.
- Panel dotykiem w Chromium (844×390, 740×340, 360×640) z odmową schowka: wiersz zaznaczony po stuknięciu i tak samo po 3 s, drugie stuknięcie wraca do pomiaru, zwykłe kopiowanie działa.
- 14 wariantów zmierzonych ponownie: te same liczby, co wcześniej, poza jednym wywołaniem i 128 trójkątami migającego kierunkowskazu.
- Niezależna weryfikacja: PRZYJĘTE na 0b01ce2f. Pięć z siedmiu mutacji weryfikatora przeżyło (liczenie G-bufora w napisie, cień z cudzymi kośćmi, miejsce kopii L0, kości dalekich osób, przesunięcie L2). Kod jest w tych miejscach poprawny według liczników silnika i odczytu buforów z karty; testy dochodzą przed T1.
- Pełne e2e puści CI. Niesprawdzone: prawdziwy telefon, Safari na iPhonie.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
