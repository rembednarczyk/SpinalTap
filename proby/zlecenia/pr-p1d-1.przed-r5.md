Farba i kolor z wizji „Pełna moc”: miasto wygląda jak malowane, a kreska, napisy, broń i postacie zostają ostre. Całość jest za `?look=farba` i w `?look=full`. Bez parametru gra się nie zmienia.

## Co widać
- **Ściany:** kolor kamienicy w plamach, fioletowe zacieki, pociągnięcia pędzla w barwie i na brzegach światła, jak w wizji. Wzory są związane ze światem, więc nie pływają po ekranie. Im ciemniej, tym mocniej widać pędzel, a cień idzie w plamy śliwki, granatu i rdzy. Dom zachowuje przy tym część własnej barwy.
- **Dzień:** słabsze zacieki, głębsze plamy. Pas za szyldami jest bez malunku.
- **Ziemia, dachy i rolety:** same lekkie pociągnięcia. Bruk gaśnie stopniowo, a dalej zostaje co ósmy rząd jako przerywana fuga.
- **Kolor:** cienie schodzą w śliwkę światła dzielnicy, najgłębsza czerń ma dno. Jasność ulicy ustala nadal mrok z P1b.
- **Na farbie, nie pod nią:** kreska, fugi płyt i bruku, bonie, gzymsy, szprosy.
- **Czyste zostają:** postacie, ludzie siedzący na ławkach i przy stolikach, broń, szyldy, neony i kable. Para przed postacią już tego nie zmienia. Skaner zdejmuje farbę.

## Jak to działa
- `npr/paint-look.ts` (filtr Kuwahary) i `npr/film-curve.ts` (kolor): liczby z `docs/plany/karta-wizji.md` i `post.js` próby.
- `npr/wall-paint.ts`: malunek ściany i jej cień według karty i kodu próby (`gl.js`), jedna tekstura 256² liczona przy starcie, wspólna dla ścian i ziemi.
- `npr/paint-pass.ts`: jeden przebieg całego ekranu, pierwszy w łańcuchu, przed cieniem styku i kreską. Odbicia mokrej ulicy (P1c) wchodzą przed farbę.
- Materiały zapisują w alfie sceny, co farba omija. `keepMarks` pilnuje, żeby rzeczy przezroczyste tego nie nadpisywały.

## Odstępstwa od karty wizji
| Liczba | Dlaczego inaczej |
| --- | --- |
| krzywa i odcień nie zmieniają jasności cieni, bez ekspozycji 1,16 | jasność cieni ustala mrok P1b |
| odcień cienia ze światła otoczenia dzielnicy, zamiast stałego granatu | stały granat dawał zimną czerń (R/B 0,60 na Krakowskim) |
| dno czerni 0,04 tylko na ścianach, reszta 0,028 | wyższe na ziemi obniżało kontrast ciemnej sylwetki na ciemnym tle |
| plamy barwy cienia z siłą 0,3 | pełna siła dawała rdzawe i zielone kleksy |
| w dzień zacieki 0,6 nocnych, plamy 1,7 raza głębsze | w równym świetle zacieki robiły się wzorem |
| wzory ściany i próg pędzla (660 zamiast 1800) przeliczone | wizja liczy w świetle liniowym, gra trzyma wartości ekranu |
| malunek ściany razy 1,088 nocą i 1,035 w dzień, wzory o 1,5 mipmapy grubsze | oddaje jasność zabraną przez zacieki; drobniejsze migały |
| w dzień słońce bez przesunięcia progu | równo oświetlona ściana robiła się w łaty |
| jasne światła trzymają barwę dzielnicy, winieta gasi tylko światło | pomarańczowe okno robiło się żółte |

Winiety i kontrastu z `Grading` nie wyłączałem, bo nie działają na shadery miasta (tylko na zwykłe materiały Babylona). To samo dotyczy krzywych dzielnic. Ziarno ma z farbą połowę siły.

## Pomiary (przed = P1b, noc w deszczu)
| Miara | Przed → po |
| --- | --- |
| cień poniżej 0,12 | klinika 54,7 → 54,9%, Neon Koi 67,7 → 66,7%, deptak 77,7 → 77,4%, dachy 83,0 → 82,8%, Rynek 49,3 → 48,9% |
| R/B cienia (jasność 0,06–0,12) | klinika 0,77 → 0,88 (wizja 0,88), Neon Koi 0,81 → 0,88 (1,08), deptak 0,77 → 0,88 (0,86), dachy 0,71 → 0,84 (0,78), Rynek 0,62 → 0,66 |
| prawie czarne (poniżej 0,04) | klinika 20,0 → 14,4%, Neon Koi 38,4 → 17,0%, deptak 38,6 → 30,5%, dachy 33,2 → 25,5% |
| zmienność jasności ściany w cieniu | klinika 0,05 → 0,26, ciemny dom przy Neon Koi 0,12 → 0,16 i 0,22 → 0,23, deptak 0,17 → 0,33 |
| kontrast ośmiu sylwetek (ta sama poza na obu tłach) | pięć w górę, trzy w dół o najwyżej 0,003 (Seki 0,161 → 0,159) |
| piksele postaci, broni i napisów zmienione przez farbę | 0 w 15 kadrach |
| migające piksele | marsz 1,20 → 1,20%, obrót 1,68 → 1,63% |
| reszta po dopasowaniu ruchu (pływanie) | marsz 1,88 → 1,82, obrót 1,85 → 1,78 poziomu z 255 |

Kontrast sylwetek nie wszędzie rośnie. W osobnych kadrach (inna klatka animacji przed i po) spada przy stoliku 0,135 → 0,121, u siedzącego na ławce 0,223 → 0,218, a u trzech małych postaci w oddali o 6–25% (najmocniej 0,117 → 0,088).

**Koszt klatki, bez karty graficznej, na zajętej maszynie** (mediana w ms, więc liczy się stosunek, nie wartość):

| Jakość | Przed | Po | Sam przebieg farby | Przebiegi ekranu | Wywołania rysowania |
| --- | --- | --- | --- | --- | --- |
| `high` | 3578 | 3674 | 307 | 9 → 10 | 439 → 440 |
| `medium` | 2555 | 2745 | 176 | 6 → 7 | 426 → 427 |
| `low` | 687 | 1334 | 132 | 3 → 3 (farba zamiast linii prędkości) | 274 → 274 |

**Podział na `low`** (osobny pomiar, trzy biegi pod rząd): bez farby 697 ms, pędzel i kolor bez malunku 877 (+180), całość 1135 (malunek +258). Wcześniejszy pomiar niezależny: 683, 790 i 942 (+107 i +152). Malunek kosztuje więc więcej niż pędzel z kolorem.

Są dwa osobne wyłączniki, gdy telefon nie wyrobi: najpierw malunek (`PAINTED` w `toon-material-factory.ts`), potem pędzel (przebieg farby). Kolor zostaje.

Pamięć: tekstura wzorów 0,35 MB i jeden bufor ekranu na `high` i `medium`. 

## Sprawdzone
- Dowód: testy padają na plikach sprzed zmiany i przechodzą z nią. Mutacje: 364, każdy próg w obie strony, wszystkie wykryte. `--auto-progi`: 8 z 10, a dwie pozostałe zmieniają numer trybu rysowania broni (`SOLID_MODE`), który jest nazwą, nie progiem.
- Bez parametru: klatka odniesienia (`?reference`) ma 0 różnych pikseli wobec `main` sprzed #2094. Tekst shaderów się różni, wynik jest ten sam.
- Ogranicznik błysków przepuścił 3 z 8 i odmówił kolejnym; opcja mniejszych efektów zdejmuje i przywraca cień styku i poświatę.
- `pnpm gates`: zielone (7 z 7). Złoty hash i budżety bez zmian. `e2e/npr-perf.spec.ts`: 17 z 17, migawki bez zmian (load 4,1 na starcie, 3,4 na końcu). Pełne e2e puszcza CI.
- Pomiary i kadry są z kodu sprzed scalenia #2094 (`4c1606007`); po scaleniu obejrzane trzy kadry: klinika, Neon Koi, deptak.

## Czego nie ma
- Czasu na prawdziwym telefonie: do zmierzenia w P2, osobno malunek ściany i osobno przebieg farby.
- Malunku na drzwiach, cokołach przy drzwiach i markizach: mają własne materiały i zostają dla P3a-3.
- Światła i mgły (P1d-2), mokrej ulicy (P1c), tynku z ubytkami i cegłą (P3a-3). Dlatego Neon Koi, deptak i dachy są nadal dużo ciemniejsze niż w wizji.
- Farby na oknach nadbudów z #2094: mają znak światła, więc pędzel ich nie dotyka, a okna kamienic biorą ćwierć farby.
- Odcień kabla łapie też inne rzeczy w tym samym kolorze: zostają bez farby.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
