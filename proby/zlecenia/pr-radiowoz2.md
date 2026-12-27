Naprawia: G-2136, G-2137.

Część G-1803 i część G-2143: oba wpisy zostają otwarte.

## Co się zmienia
- **G-1803, część:** radiowóz na wezwaniu:
  - pojawia się tylko tam, gdzie ruch zostawia mu miejsce, i nie szybciej, niż zdąży zwolnić przed zakrętem albo autem przed nim (dotąd czasem w aucie albo z prędkością syreny tuż przed zakrętem);
  - trzyma się swojej linii, gdy obok jeździ się z przeciwka albo ktoś jest na pasie obok, zamiast ścinać zakręt;
  - zwalnia przed autem, które jego droga mija, a jego nadwozie by zaczepiło, także gdy ma je już obok kadłuba.
- **G-2137:** w zakręt ostrzejszy, niż umie skręcić, wjeżdża wolniej i przyspiesza dopiero ustawiony wzdłuż pasa. Na końcu drogi staje prosto.
- **G-2136:** ruch czyta pas po łuku, gdy stoi albo jedzie na nim radiowóz Tessenu poza pościgiem. Auta Seki, prosta i pościg jak dotąd.
- **G-2143, część:** ruch poprzeczny przestaje czekać na radiowóz na wezwaniu, który sam stoi ponad 3 s. Radiowóz nie staje już na zawrotce.

Pościg zostaje bez zmian: wejście w ruch, trzymanie linii, czytanie łuku i nieczekanie na stojący radiowóz działają tylko poza nim. Zmierzone ponownie na końcowym kodzie: 12 z 12 scen pościgu pieszo (Grafa, al. Tysiąclecia, Biernackiego i Lubartowska, ziarna 611-613) identycznych z bazą co do kroku, zderzenia 36 → 36. Drugi zestaw 12 scen (ziarna 501-503) też identyczny, 38 → 38. Bez ograniczenia G-2136 do jazdy poza pościgiem w pierwszym zestawie zmieniało się 8 scen, a zderzeń było 40. Po odwołaniu pościgu radiowozy jeżdżą jak na wezwaniu. Objazd wraku i reguła ulic jednokierunkowych z #2132 bez zmian; ich testy przechodzą bez edycji.

## Pomiar (te same ziarna i miejsca, baza 50db27cc8 → po)

| Zestaw | Przejazdy | Dojechało | Mediana dojazdu* | Postoje > 60 s | Zderzenia z ruchem (największe) | Ze ścianą (największe) | Poza jezdnią |
|---|---|---|---|---|---|---|---|
| podstawowy, 80 scen | 58 → 58 | 56 → 56 | 24,7 → 25,2 s | 2 → 2 | 6 → 3 (41,9 → 4,9 kJ) | 20 → 4 (95 → 8,7 kJ) | 28,2 → 5,9 s |
| z drugim wezwaniem, 40 | 53 → 54 | 49 → 50 | 25,6 → 27,6 s | 7 → 7 | 4 → 0 (39,9 kJ → brak) | 25 → 0 (94,5 kJ → brak) | 53,6 → 7,4 s |
| dodatkowe miejsca, 36 | 32 → 32 | 30 → 30 | 20,4 → 22,4 s | 2 → 2 | 3 → 0 (10,6 kJ → brak) | 17 → 0 (88,4 kJ → brak) | 9,1 → 4,5 s |
| Grafa z wrakiem S 290, 16 | 16 → 16 | 15 → 16 | 21,7 → 20,9 s | 1 → 0 | 0 → 2 (1,4 kJ) | 0 → 0 | 3,6 → 6,8 s |
| sceny niezależnej kontroli, 104 | 96 → 96 | 82 → 92 | 23,4 → 24,0 s | 15 → 6 | 19 → 7 (101,8 → 5,5 kJ) | 20 → 4 (87,6 → 4,9 kJ) | 533,6 → 396,4 s |
| **razem bez powtórzeń, 299** | 278 → 279 | 255 → 267 | 23,4 → 24,1 s | 27 → 17 | 35 → 13 (101,8 → 6,3 kJ) | 82 → 8 (95 → 8,7 kJ) | 632,5 → 421,7 s |

*Tylko przejazdy, które dojechały przed i po. Razem zawiera też Grafę S 220 na 24 ziarnach. Osobno liczone uderzenia w obiekt, którego sonda nie nazwała: 10 → 8, najmocniejsze 14 → 3,1 kJ. Wszystkie 8 po zmianie to auto zaparkowane na Biernackiego S 499 (niżej).

- **Czas dojazdu:** mediana razem +3 %, ale cel 5 % trzyma się tylko łącznie i tylko w tym zestawie. Drugie wezwanie +8 %, dodatkowe miejsca +9 %, Grafa S 220 na 24 ziarnach 18,4 → 21,0 s (+14 %). Według ulic: 3 Maja 23,4 → 25,6 s, Grafa 21,2 → 22,9 s, Lubartowska 43,1 → 51,3 s (droga z kilkoma zawrotkami, które radiowóz przedtem ścinał nawet o 11 m).
- **Czas dojazdu w niezależnej kontroli** (168 scen, nowe ziarna 601-608): mediana 23,0 → 25,0 s (+9 %). Ulice ze zlecenia 22,8 → 23,5 s (+3 %). Ulice spoza zlecenia (Narutowicza, Świętoduska, Podzamcze, Mełgiewska, Turystyczna, Andersa, Wodopojna, Chopina) 21,3 → 25,1 s (+18 %).
- **Uderzenia w stojące auto: 26 → 12, cel „0 na swoim pasie” nie jest spełniony.** W auta ruchu 18 → 4, w zaparkowane na Biernackiego 8 → 8. Na bazie były jeszcze dwa uderzenia w nierozpoznany obiekt na Lubartowskiej S 607 (8,4 i 14 kJ), teraz ich nie ma.
  - Cztery w auta ruchu to otarcia bokiem w ciasnym skręcie o auto czekające na innym pasie: Lubartowska S 626 (2 kJ, dwie sceny), S 608 (0,3 kJ) i Grafa S 407 (0,6 kJ).
  - Osiem to zawsze to samo miejsce, Biernackiego S 499 (ziarna 11, 13 i 15, 3,1 kJ): metr przed końcem drogi radiowóz, jadąc po swojej linii, wjeżdża przodem w zaparkowanego hatchbacka. Na bazie jest tam tyle samo uderzeń (do 3,2 kJ).
  - W auto jadące wolno (2,8 m/s), które zjechało mu na bok, uderzył raz: 5,5 kJ, al. Tysiąclecia S 472, ziarno 307.
- **Najmocniejsze znane zderzenie po zmianie: 18,3 kJ, Turystyczna S 330** (trasa 94, ziarno 608, mały ruch, z niezależnej kontroli). Radiowóz stał i przepuszczał, a auto trasy 95 wjechało w niego z 10,6 m/s. Na bazie ta scena nie ma zderzenia. Najmocniejsze w tabeli to 6,3 kJ.
- **Niezależna kontrola, zderzenia:** z ruchem 21 → 10 (największe 50,9 → 18,3 kJ), ze ścianą 50 → 4 (92,5 → 2,5 kJ).
- **Grafa S 220, ziarno 308** (10,9 kJ w poprzedniej wersji): 0 zderzeń, dojazd 38,3 s; na bazie 27,4 s.
- **Ściany:** zostają otarcia o barierki, najmocniejsze 8,7 kJ na 3 Maja S 227 (ta sama scena na bazie: 31,7 kJ w ścianę i 9,1 kJ w stojące auto).
- **Powroty** (poza tabelą): 8 → 6 uderzeń, najmocniejsze 32,5 → 1,4 kJ. Po zmianie pięć po 0,6 kJ i jedno 1,4 kJ, wszystkie na Biernackiego S 499-521.
- **G-2136**, osobny pomiar sprzed ostatnich poprawek; ograniczenie do jazdy poza pościgiem tych scen nie dotyczy, bo nie ma w nich pościgu: radiowóz zaparkowany na łuku Grafy, trasy 90 i 91, 104 sceny: zderzenia w 9 scenach (do 23,3 kJ) → 0. (Treść commita G-2136 podaje błędnie 22 miejsca, a commita 78e253b7f 5 scen migawki zamiast 4.)

## Czego nie ma
- **G-1803, zaparkowane auta:** radiowóz na wezwaniu nie widzi aut zaparkowanych z kafli mapy, bo `obstacles()` (`police-stages.ts`) czyta tylko auta ruchu, auta z fizyką i ciała. Stąd uderzenia na Biernackiego S 499 i na Narutowicza S 134: w 3 z 8 scen przyspiesza po zakręcie 1,1 m od swojej linii i ociera zaparkowane auto (1,7-2,3 kJ). Na bazie w tych samych scenach uderzał w ścianę z siłą ok. 80 kJ.
- **G-1803, Turystyczna S 330:** auto ruchu potrafi wjechać w radiowóz, który stoi i przepuszcza (18,3 kJ, wyżej).
- **Prusa (część G-2137) nie odtwarza się:** na drogach, które wybiera gra, przed zmianą 0 s poza jezdnią i 0 uderzeń w ścianę, także z wezwaniem na S 560, 590 i 620.
- **G-2143, naprawione zakleszczenie na Lubartowskiej (trasa 13, S 621):** radiowóz stał tam ponad 100 s, bo na zawrotce prędkość skrętu wychodziła mu 0,3 m/s, a przy takiej zaciągał hamulec. Ruch ustawiał się przy nim dopiero potem. Teraz jedzie najmniej 1 m/s. Wezwanie Lubartowska S 700: 12 → 18 dojazdów na 19 scen.
- **G-2143, reszta:** 80-83 s za zaparkowanym radiowozem na Biernackiego S 488 (ulica dwukierunkowa, nie wolno go objechać; reguła z #2132); Biernackiego S 1045 za końcem pasa tras 111 i 112, dopóki gracz patrzy; al. Tysiąclecia S 467-469 w kolejce trasy 70 (przyczyna nieustalona); Lubartowska S 616, ziarno 316, 102 s. Tak samo jak przed zmianą stoją też 3 Maja S 142 (117 s) i Ruska S 258 (106 s). Na Narutowicza S 103 (trasa 8, wezwanie S 250, duży ruch) radiowóz stoi za autem trasy 9: ziarno 602 stoi przed zmianą i po niej, a ziarno 608 dojeżdżało w 50,6 s i teraz stoi 99 s i nie dojeżdża. Jeden przejazd na Biernackiego (S 500, ziarno 13, duży ruch) dojeżdżał przedtem po 108,6 s, a po zmianie nie dojechał w 150 s. Biernackiego S 449 (wezwanie S 480): 108-110 s, przed zmianą 103-112 s.
- Gdy na skrzyżowaniu radiowóz i auto ruchu staną sobie nawzajem na drodze, żadne nie ustępuje, dopóki gracz na to patrzy.
- Na jednokierunkowej ulicy z wolnym pasem obok radiowóz nadal bierze zakręt szeroko: trzymanie linii wydłużało tam dojazd o kilka sekund.
- Auto z boku, które samo skręca w chwili wejścia radiowozu, potrafi go jeszcze otrzeć: al. Tysiąclecia S 469, ziarno 16, 2,8 kJ.

## Testy
- `police-keep-line`, `police-comes-on` (G-1803), `police-corner` (G-2137, G-2143), `traffic-parked-bend`, `traffic-parked-bend-street` (G-2136), `police-stood` (G-2143). `pnpm dowod` dla każdego z sześciu: pada bez zmiany, przechodzi z nią.
- Wszystkie testy `police*`, `traffic*` i `determinism*`: 816 zielonych na końcowym kodzie (104 pliki).
- Mutacje `docs/mutacje/radiowoz-ruch.json`: 72, wszystkie padają na GitHubie (69 w poprzednim biegu, 3 nowe w ostatnim: czytanie łuku także w pościgu, zasięg bez drogi hamowania, wejście sprawdzane tylko przy tyle radiowozu). Dwie ostatnie znalazła niezależna kontrola; brakujące testy są dopisane. Z pięciu mutacji niezależnej kontroli, które przedtem przechodziły, cztery teraz padają; piąta dotyczyła warunku `most > PASS_SPEED`, który usunąłem jako zbędny (te same wyniki 8 przejazdów przy wraku na Grafie). `--auto-progi` dołożyło 34 mutacje stałych; 13 z nich, na dawnych stałych ruchu (`traffic-siren.ts`, `traffic-yield.ts`), których ta zmiana nie rusza, ta lista testów nie łapie.
- `pnpm gates`: wszystkie zielone (typecheck, lint, depcheck, code-health, testy powiązane, hashe, build). e2e nie było puszczane.
- Migawki: `police-unit-golden` (trzy sceny z wezwaniem i dwie pościgu pieszo, te dopiero po odwołaniu pościgu; ograniczenie G-2136 żadnej z nich nie zmienia) i `traffic-golden` (przejazd syreny) zmienione przez nową jazdę na wezwaniu. PIT, blokada i pościg autem stoją. Złote hashe, zapis i budżety bez zmian.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
