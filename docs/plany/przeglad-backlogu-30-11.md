# Przegląd backlogu 30.11

Prośba użytkownika z 30.11 („jak tam idzie pokrycie backlogu?”, „zrób ten przegląd sam”). Przegląd sekcji „Następne” w `docs/backlog.md` na `origin/main` z 30.11 przed południem: 63 pozycje najwyższego poziomu, 176 linii.

Metoda: każda pozycja sprawdzona w treści backlogu, historii commitów (`git log --grep` po ADR i słowach kluczowych), kodzie (pliki, które pozycja wymienia) oraz w rejestrze i archiwum glitchy (identyfikatory G w treści: otwarte w `docs/glitches.md`, zamknięte w `docs/glitches-archiwum.md`). Pozycje, których nie dało się ocenić bez uruchomienia gry albo dłuższego pomiaru, mają dopisek „nie sprawdzono głębiej”.

## Wynik w liczbach

| Ocena | Pozycji | Znaczenie |
|---|---:|---|
| Zapis stanu albo zamknięte | 22 | Notatka z nocy, decyzja, obserwacja albo zrobiona praca. Do archiwum; reszta jest w rejestrze glitchy albo w innej pozycji |
| Częściowo zrobione | 27 | Część etapów w main, reszta konkretna (kolumna „Co zostaje”) |
| Otwarte, nie zaczęte | 9 | Plan albo pomysł bez kodu w main |
| Duplikaty | 5 | Ta sama praca w dwóch pozycjach. Scalić w jedną |

Pozycji z realną pracą do zrobienia jest 36 (częściowe i otwarte). Pozostałe 27 to głównie zapisy stanu z nocy 15.11–24.11 i duplikaty, które zajmują ok. 60% tekstu sekcji (pozycje 13, 19 i 20 mają razem ok. 45 000 znaków).

## Pozycje

Numer to kolejność w sekcji „Następne” na 30.11. „Zapis” oznacza pozycję do przeniesienia do `docs/backlog-archiwum.md`.

| # | Pozycja | Ocena | Co zostaje | Dowód |
|---:|---|---|---|---|
| 1 | Pogoda (ADR-0112) | częściowo | Etap 3 (wpływ na rozgrywkę). Chmury czekają na migawkę NPR (gałąź `feat/adr0112-chmury`, G-1050) | Etap 1 i 2 w main: #1197–#1217 (deszcz, mgła, smog, mokrość, burza, `?weather=`) |
| 2 | Plac przed Centrum Kultury (ADR-0111) | częściowo | Etapy 2 (sim: występy, widzowie) i 3 (engine) | Etap 1 (karta lokacji) w main |
| 3 | Grunt ulic z grafu (ADR-0104) | częściowo | Stare Miasto z brukiem, E5, E6; G-982, G-984–G-988, G-991, G-995 | E1–E4 w main (#1090, #1096) |
| 4 | Jednolitość chodników | otwarte | Kroki 1–2 wstrzymane do E6 ADR-0104 | Gałęzie `fix/chodnik-*` nie scalone |
| 5 | Czasy jobów CI | częściowo | Odświeżanie czasów shardów, profil W-3 | Shardy według czasów w #1109 |
| 6 | Plac Zamkowy nocą (24.11) | zapis | Brak | Próba i wniosek, bez otwartych G |
| 7 | Diagnoza bruku Podzamcza (24.11) | zapis | Brak | Przeszło do E4 ADR-0104 (#1096) |
| 8 | Auta na parkingach | częściowo | Parkingi 10–17 m, wąskie pasy | Pierwsza tura w main |
| 9 | Archikatedra i Plac Katedralny | częściowo | K5b (G-968, G-969) | 6 G z pozycji w archiwum |
| 10 | Stan po nocy 24.11 | zapis | G-965 (w rejestrze) | |
| 11 | Decyzje 23.11 w nocy | zapis | G-965 (w rejestrze) | |
| 12 | Tryb nieobecności 23.11 wieczór | zapis | G-053, G-063, G-965 (w rejestrze) | 3 G w archiwum |
| 13 | Polecenie 23.11 przed snem | zapis | G-053, G-063 (w rejestrze) | 7 400 znaków notatek nocnych |
| 14 | Koszt bloków rekwizytów z daleka | otwarte | LOD bloków rekwizytów | Pomiar z 22.11, bez zmiany w kodzie |
| 15 | Wyposażenie wnętrz z katalogu i generatora | częściowo | Generator dla kolejnych wnętrz | Katalog w main |
| 16 | Zasady pomieszczeń w całej grze | częściowo | Karty dla wnętrz bez kart | `docs/zasady-lokacji.md` §12–§17 w main |
| 17 | Karty pomieszczeń i detal z Blendera (ADR-0098) | częściowo | Detal z `tools/blender/` dla kolejnych kart | `pnpm rooms:write` w main |
| 18 | Polecenie 21.11 w nocy | zapis | Brak | |
| 19 | Alchemia 19.11 (decyzje pod nieobecność) | zapis | G-492, G-947, G-949, G-950, G-952 (w rejestrze); etapy w pozycji 47 | 24 000 znaków, 12 G w archiwum |
| 20 | Decyzje 17.11 rano | zapis | G-732, G-924, G-932, G-933 (w rejestrze) | 13 500 znaków, 19 G w archiwum |
| 21 | Audyt skradania i walki 17.11 | zapis | Brak | 8 G w archiwum |
| 22 | Playtest W-3 „Dwie drogi” | zapis | Brak | 9 G w archiwum |
| 23 | Podgonić rozgrywkę: cztery kierunki | zapis | Kierunki prowadzą pozycje 24 i 53 | Decyzja z 17.11 |
| 24 | Wycinek pierwszy | zapis | Brak | 4 G w archiwum, W-3 w main |
| 25 | Place budowy w wersji cyberpunk | częściowo | Nie sprawdzono głębiej, co z planu zostało po etapie 2 | Etap 2 w main (#649) |
| 26 | Po G-898 do przeglądu kuratora | zapis | Brak | G-898 w archiwum (#655) |
| 27 | Place budowy etap 2 przyjęte | zapis | Brak | #649 |
| 28 | `generate` zależy od zestawu chunków | zapis | G-1006 (w rejestrze) | |
| 29 | Limit 25 min joba e2e liczy czekanie | zapis | Brak | Obserwacja CI |
| 30 | Ubrania jako assety (ADR-0086) | duplikat z 56 | Ikony przedmiotów, pancerz | 4 commity ADR-0086, ostatni #818 |
| 31 | ADR-0083 kroki 1–2 w PR #583 | zapis | Brak | 28 commitów ADR-0083 w main |
| 32 | Woda na ulicach (ADR-0084) | częściowo | Etapy 2–4 (sonda z paralaksą i Fresnel, kręgi deszczu i wysychanie do zgrania z pogodą, SSR na high) | Etap 1 w main (#591); mokrość według pogody w ADR-0112 (#1204). Poprawka 30.11: w pierwszej wersji przeglądu błędnie jako duplikat pogody |
| 33 | Zaległości rejestru przed W-3 | zapis | 22 G są w rejestrze, pozycja dubluje rejestr | 15 G w archiwum |
| 34 | Strategia po ocenie kierunku (14.11) | zapis | G-041, G-190, G-726, G-816 (w rejestrze) | Kolejność z 14.11 zastąpiona przez pozycje 23 i 53 |
| 35 | Doki: Sektor W-3, montownia Tessen | częściowo | Nie sprawdzono głębiej etapów wnętrz i pomostu | W-3 grywalny w main (ADR-0082) |
| 36 | Zaawansowana grafika silnika | częściowo | Krok 4: cień księżyca 4096 (nie znalazłem w main) | MSAA (#506), cień kontaktowy (#520), bloom w `screen-fx.ts` |
| 37 | Mieszkańcy: tożsamość, plan dnia, wiedza | otwarte | Całość. Nie sprawdzono głębiej, ile z planów dnia ADR-0017 już spełnia założenia | |
| 38 | Animacje ruchu: chód w bok, w kucki | częściowo | G-732, G-750 | 2 G w archiwum |
| 39 | ADR-0079 urządzenie docelowe i APK | częściowo | Sekrety podpisu (użytkownik), pomiar na telefonie (użytkownik) | Etapy 1–2 w main (#465, #469, #470) |
| 40 | Modele drzwi kliniki i Neon Koi | otwarte | Całość | Brak commitów |
| 41 | Przesłanianie dla kamery we wnętrzu | otwarte | Całość; G-595 | Brak commitów |
| 42 | Opieka nad mapą i pokrycie przeglądów | częściowo | Narzędzie liczące pokrycie i plansza; G-508 | `docs/mapa-pokrycie.json` w main, komórki przejrzane 8.11–12.11 |
| 43 | NPC na modelach z assetów | częściowo | Etap 5; G-515, G-518, G-546, G-585, G-590 | Etapy 2, 3a, 3, 4a, 4b w main |
| 44 | Obezwładnienie (ADR-0075) | częściowo | Etap 3 (zwłoki) | Etapy 1–2 w main (#359, #371) |
| 45 | ADR-0060 w kolejce za chwytem | duplikat z 57 | Etapy 3–6 (potok TTS, `LineSpoken`, pliki głosu) | Etap 1 w main (#360); brak `tools/voice` i `public/voice` |
| 46 | Plac Litewski: zieleń i beton | częściowo | Porównanie kuratora z ortofoto i zdjęciami | G-721 w archiwum |
| 47 | Alchemia według przetargu (ADR-0074) | częściowo | Etapy 5 (P−2, schron, skrytka Hebi), 8, 9, 10; G-302, G-384, G-397, G-526 | 22 commity ADR-0074 od 10.11, świetlik #1214 |
| 48 | Uwagi z testowego przebiegu 4.11 | zapis | G-354 (w rejestrze), likwidacja targowiska na al. Tysiąclecia, winda (G-284) | 12 G w archiwum; reputacja, skradanie, broń, metro w main |
| 49 | Sieć trakcyjna trolejbusów z OSM | otwarte | Całość, niski priorytet | |
| 50 | Hologram kościoła św. Michała | częściowo | G-053; zadanie „Wierni hologramu” w toku | `packages/sim/src/content/fara-holo.ts` w main, znicze #1127 |
| 51 | Wierniejszy Zamek Lubelski | częściowo | G-207, pchli targ, detal z daleka | 2 G w archiwum |
| 52 | Sprzątanie god objectów | zamknięte | Brak; zapadka pilnuje | `tools/code-health/test/god-objects-baseline.json` jest pusty: żadna klasa nie ma ponad 20 metod |
| 53 | Plan z audytu luk | częściowo | P0: stabilne e2e, trudność (ADR-0089 częściowo), ADR-0059 etapy 2–8, celowanie; P1: raporty błędów, jakość na telefonie, osłony, granaty, ADR-0106 etapy 2–5, ADR-0107 dalej | P0.1, P1.5 etap 1 (#1097), P1.7 częściowo (#1100), P1.8 (#1098) |
| 54 | Żywe miasto, assety CC0 (ADR-0058) | częściowo | Decale na ścianach z oknami i dalsze etapy | Etapy 2–9 w main, 7 commitów od 10.11 |
| 55 | Fasady bliżej prawdziwego Lublina | otwarte | Całość (plan na później, decyzja z 2.11) | |
| 56 | Assety ubrań i ekwipunku | duplikat z 30 | Jak 30 | |
| 57 | ADR-0060 głosy i dźwięk | duplikat z 45 | Jak 45; kroki według nawierzchni, deszcz zależny od pogody (zrobione w ADR-0112) | |
| 58 | Włączenia pasów (ADR-0055) | otwarte | Całość, odłożone decyzją z 31.10; G-074 | Brak commitów ADR-0055 |
| 59 | Więcej danych z OSM (ADR-0064) | częściowo | Etapy 2, 3, 5–15 | Etapy 1 i 4 w main (#118); 0 commitów od 10.11 |
| 60 | Okna wnętrz zgodne z elewacją (ADR-0061) | częściowo | Kontrola skanu okien przy wnętrzach | Etap 1 w main, 6 commitów od 10.11 |
| 61 | Wnętrza zabytków z wątkiem | otwarte | Całość (propozycja z 31.10) | |
| 62 | Zabytki z własnej geometrii (ADR-0062) | częściowo | Dalsze zabytki | 4 commity od 10.11 |
| 63 | Alchemia 2077 (ADR-0063 etap 4) | duplikat z 47 | Jak 47 | |

## Propozycje porządków

1. **Archiwum.** Przenieść 22 pozycje z oceną „zapis” albo „zamknięte” do `docs/backlog-archiwum.md` (6, 7, 10–13, 18–24, 26–29, 31, 33, 34, 48, 52). Reszty z nich są już w rejestrze glitchy; dwie reszty bez numeru G (targowisko na al. Tysiąclecia i winda z pozycji 48) dopisać do pozycji 47 (Alchemia).
2. **Scalenia.** 30 i 56 w jedną pozycję „Ubrania, pancerz i ikony”; 45 i 57 w jedną „Głosy i dźwięk (ADR-0060)” bez części zrobionej przez pogodę; 47 i 63 w jedną „Alchemia”.
3. **Kolejność.** Po porządkach sekcja ma 38 pozycji. Na górze zostają decyzje użytkownika z 26.11–29.11 (pogoda, Centrum Kultury, grunt z grafu) i plan z audytu luk (53), który zbiera P0 i P1.

**Wykonane 30.11** (prośba użytkownika „pozbądź się duplikatów, posprzątaj, poscalaj”): 22 pozycje i 3 scalone duplikaty (56, 57, 63) w `docs/backlog-archiwum.md` („Przeniesione 30.11”); treść duplikatów dopisana do pozycji 30, 45 i 47, reszty z pozycji 48 do pozycji 47; pozycja 32 dostała stan zamiast usunięcia. Sekcja „Następne” ma 38 pozycji.

## Czego nie sprawdzono

- Pozycje 25, 35 i 37 tylko po historii commitów, bez uruchomienia gry.
- Stan kroków 3–4 pozycji 36 (bloom i cień 4096) według nazw commitów; bloom jest w `screen-fx.ts`, ustawienia cienia 4096 w kodzie nie znalazłem.
- Treści G otwartych nie czytałem ponownie: ocena opiera się na tym, w którym pliku rejestru jest numer.
