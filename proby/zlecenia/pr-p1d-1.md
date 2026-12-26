Farba i kolor z wizji „Pełna moc”: miasto wygląda jak malowane, a kreska, napisy, broń i postacie zostają ostre. Całość jest za `?look=farba` albo `?look=full,farba`. Samo `?look=full` farby nie włącza (decyzja użytkownika z 26.12: rozstrzygnie o niej, gdy pełna moc będzie cała). Bez parametru gra się nie zmienia.

## Co widać
- **Ściany:** kolor kamienicy w plamach, fioletowe zacieki, pociągnięcia pędzla w barwie i na brzegach światła, jak w wizji. Wzory są związane ze światem, więc nie pływają po ekranie. Im ciemniej, tym mocniej widać pędzel. Dom ceglasty albo brązowy ma jeden kolor w jaśniejszych i ciemniejszych plamach, a cień szarego domu idzie w śliwkę, granat i rdzę.
- **Opaski okien i gzymsy:** spokojne, bez pociągnięć, pędzel ich nie zamazuje. Jasny stiuk to P3a-3.
- **Ściany bez okien:** attyki, szczyty, przejścia bramne, zabytki (Brama Krakowska, zamek, katedra) i nadbudowy 2077 mają ten sam malunek co domy.
- **Dzień:** słabsze zacieki, głębsze plamy. Pas za szyldami jest bez malunku, a plamy koloru gasną wokół tablic.
- **Dachy i dalekie domy:** miękkie plamy, na dalekich domach także w mgle przed nimi.
- **Ziemia i rolety:** same lekkie pociągnięcia. Bruk gaśnie stopniowo, a dalej zostaje co ósmy rząd jako przerywana fuga.
- **Kolor:** cienie schodzą w śliwkę światła dzielnicy, od 60 do 160 m zostają w granacie mgły, najgłębsza czerń ma dno. Jasność ulicy ustala nadal mrok z P1b.
- **Na farbie, nie pod nią:** kreska, fugi płyt i bruku, bonie, gzymsy, szprosy.
- **Czyste zostają:** postacie, ludzie siedzący na ławkach i przy stolikach, broń, szyldy, neony i kable. Para przed postacią już tego nie zmienia. Skaner zdejmuje farbę.

## Jak to działa
- `npr/paint-look.ts` (filtr Kuwahary) i `npr/film-curve.ts` (kolor): liczby z `docs/plany/karta-wizji.md` i `post.js` próby.
- `npr/wall-paint.ts`: malunek ściany i jej cień według karty i kodu próby (`gl.js`), jedna tekstura 256² liczona przy starcie, wspólna dla ścian i ziemi.
- `PLAIN_WALL` w `mapcity/facade-frame.ts`: ściana bez okien i listwa mają ten sam kod elewacji, więc rozróżnia je miejsce nasionka w jego przedziale. Czyta to tylko farba, reszta shaderów widzi to samo nasionko.
- `npr/paint-pass.ts`: jeden przebieg całego ekranu, pierwszy w łańcuchu, przed cieniem styku i kreską. Odbicia mokrej ulicy (P1c) wchodzą przed farbę.
- Materiały zapisują w alfie sceny, co farba omija. `keepMarks` pilnuje, żeby rzeczy przezroczyste tego nie nadpisywały.

## Odstępstwa od karty wizji
| Liczba | Dlaczego inaczej |
| --- | --- |
| krzywa i odcień nie zmieniają jasności cieni, bez ekspozycji 1,16 | jasność cieni ustala mrok P1b |
| odcień cienia ze światła otoczenia dzielnicy, zamiast stałego granatu, do 60–160 m | stały granat dawał zimną czerń (R/B 0,60 na Krakowskim), a śliwka w oddali różową panoramę |
| dno czerni 0,04 tylko na ścianach, reszta 0,028 | wyższe na ziemi obniżało kontrast ciemnej sylwetki na ciemnym tle |
| plamy barwy cienia z siłą 0,3, a na domach ceglastych i brązowych tylko jaśniej i ciemniej | dawały rdzawe i zielone łaty |
| w dzień zacieki 0,6 nocnych, plamy 1,7 raza głębsze | w równym świetle zacieki robiły się wzorem |
| wzory ściany i próg pędzla (660 zamiast 1800) przeliczone | wizja liczy w świetle liniowym, gra trzyma wartości ekranu |
| malunek ściany razy 1,088 nocą i 1,035 w dzień, wzory o 1,5 mipmapy grubsze | oddaje jasność zabraną przez zacieki; drobniejsze migały |
| w dzień słońce bez przesunięcia progu | równo oświetlona ściana robiła się w łaty |
| jasne światła trzymają barwę dzielnicy, winieta gasi tylko światło | pomarańczowe okno robiło się żółte |

Winiety i kontrastu z `Grading` nie wyłączałem, bo nie działają na shadery miasta (tylko na zwykłe materiały Babylona). To samo dotyczy krzywych dzielnic. Ziarno ma z farbą połowę siły.

## Pomiary (przed = `main` bez farby, noc w deszczu, pary z jednej maszyny GitHuba)
| Miara | Przed → po |
| --- | --- |
| rozrzut odcienia R/G ściany, cel 0,08 | Kowalska noc 0,014–0,034 → 0,019–0,041, dzień 0,005–0,026 → 0,018–0,041; dom nad Setką w dzień 0,016 → 0,009 i 0,044 → 0,021 (przed dodatkową rundą 0,10–0,23) |
| to samo nad Setką nocą | 0,059 → 0,060, a w plamie światła dwóch witryn 0,080 → 0,244 (przed rundą 0,404): **nad celem**, żółte i różowe światło ma na farbie ostre brzegi |
| prawa opaska okna kliniki | zmienność jasności 0,041 → 0,047 przy murze 0,287, jasność 0,163 → 0,184 |
| górna opaska okna kliniki nocą | zmienność 0,710 → 0,517 przy murze 0,287, **nad celem** (połowa muru): pada na nią przejście światła z witryny; jasność 0,039 → 0,049 |
| zmienność jasności dachów i dalekich domów | pięć wycinków 0,062–0,179 → 0,091–0,226, wszystkie w górę |
| zmienność jasności ścian nadbudowy | czerwona wieża 0,145 → 0,212 i 0,190 → 0,263, bęben 0,037 → 0,081; w jednym z pięciu mierzonych miejsc lekko spada, 0,141 → 0,132 |
| tło tablicy Setki w dzień | rozrzut R/G 0,078 → 0,079, zmienność jasności 0,05 → 0,05 |
| R/B cienia (jasność 0,06–0,12) | panorama 0,74 → 0,78 (wizja 0,78), klinika 0,77 → 0,85 (0,88), Neon Koi 0,87 → 0,90 (1,08), deptak 0,77 → 0,86 (0,86) |
| cień poniżej 0,12 | klinika 54,0 → 53,7%, Neon Koi 64,2 → 63,1%, deptak 77,5 → 77,1%, dachy 80,5 → 80,3% |
| prawie czarne (poniżej 0,04) | klinika 17,8 → 13,0%, Neon Koi 30,0 → 14,5%, deptak 37,9 → 29,8%, dachy 28,9 → 24,5% |
| piksele postaci i wszystkiego ze znakiem „czyste” zmienione przez przebieg farby | 0 w 12 klatkach (6 na `high`, 6 na `low`, 3 i 12 m, noc w deszczu) |

Z kodu sprzed dodatkowej rundy (`4c1606007`), nie powtarzane:

| Miara | Przed → po |
| --- | --- |
| zmienność jasności ściany w cieniu | klinika 0,05 → 0,26, ciemny dom przy Neon Koi 0,12 → 0,16 i 0,22 → 0,23, deptak 0,17 → 0,33 |
| kontrast ośmiu sylwetek (ta sama poza na obu tłach) | pięć w górę, trzy w dół o najwyżej 0,003 w tym pomiarze (Seki 0,161 → 0,159) |
| migające piksele | marsz 1,20 → 1,20%, obrót 1,68 → 1,63% |
| reszta po dopasowaniu ruchu (pływanie) | marsz 1,88 → 1,82, obrót 1,85 → 1,78 poziomu z 255 |

Kontrast sylwetek nie wszędzie rośnie, więc warunek „nie niższy niż przed farbą” nie jest spełniony co do litery. W osobnych kadrach (inna klatka animacji przed i po) spada przy stoliku 0,135 → 0,121, u siedzącego na ławce 0,223 → 0,218, u trzech małych postaci w oddali o 6–25%, a najmocniej u dwóch postaci w kadrze z parą: 0,193 → 0,091 i 0,358 → 0,306. Tam inna jest też poza i para, więc nie wiadomo, ile z tego robi farba. W tej samej pozie niezależny pomiar daje spadek do 0,014 na deptaku (strażnik z 15 m 0,046 → 0,035, z 30 m 0,167 → 0,153) i do 0,025 w parze (0,225 → 0,199), a część postaci zyskuje.

Te liczby są sprzed dodatkowej rundy. Po niej, w tej samej pozie przed Neon Koi i inną miarą (różnica jasności postaci i pasa 10 px wokół niej), trzy postacie z 3 m mają 0,050 → 0,050, 0,004 → 0,034 i 0,057 → 0,052, a z 12 m 0,022 → 0,021, 0,023 → 0,013 i 0,122 → 0,113. Spadek sięga więc 0,010.

**Koszt klatki, bez karty graficznej, na zajętej maszynie, przed dodatkową rundą** (mediana w ms, więc liczy się stosunek, nie wartość):

| Jakość | Przed | Po | Sam przebieg farby | Przebiegi ekranu | Wywołania rysowania |
| --- | --- | --- | --- | --- | --- |
| `high` | 3578 | 3674 | 307 | 9 → 10 | 439 → 440 |
| `medium` | 2555 | 2745 | 176 | 6 → 7 | 426 → 427 |
| `low` | 687 | 1334 | 132 | 3 → 3 (farba zamiast linii prędkości) | 274 → 274 |

Klatka na `low` rośnie o ok. 60–95% bez karty graficznej, a większość tego to malunek ściany. Dodatkowa runda dołożyła jeden odczyt wzoru na dachach i kilka działań na ścianach; kosztu po niej nie mierzyłem.

Są dwa osobne wyłączniki, gdy telefon nie wyrobi: najpierw malunek (`PAINTED` w `toon-material-factory.ts`), potem pędzel (przebieg farby). Kolor zostaje.

Pamięć: tekstura wzorów 0,35 MB i jeden bufor ekranu na `high` i `medium`. 

## Sprawdzone
- Dowód: testy padają na plikach sprzed zmiany i przechodzą z nią. Mutacje na maszynach GitHuba: 485 z 485 wykrytych (483 z `docs/mutacje/adr0143-p1d-farba.json`, stałe liczbowe w obie strony, i 2 z `--auto-progi`).
- Bez parametru: klatka odniesienia (`?reference`) co do bajtu równa z `main` (`32054c2f`), na `high` i `low`, zmierzona na `aef3bcc8` w niezależnej kontroli. Znak ściany bez okien nie zmienia też żadnego piksela mroku, pokoi i szyb nadbudów bez farby (test na shaderze).
- Ogranicznik błysków przepuścił 3 z 8 i odmówił kolejnym; opcja mniejszych efektów zdejmuje i przywraca cień styku i poświatę.
- Wzory ścian i dachów leżą w tym samym miejscu przy każdej kamerze, a listwy zabytków są listwami (testy na całym shaderze).
- Litery szyldów mają znak „czyste” także na `low` (osobny test).
- `pnpm gates`: zielone (7 z 7). Złoty hash i budżety bez zmian. `e2e/npr-perf.spec.ts`: 17 z 17 po scaleniu #2103, migawki bez zmian względem `main` (load 4,9 na starcie, 3,0 na końcu). Pełne e2e puszcza CI.

## Czego nie ma
- Czasu na prawdziwym telefonie: do zmierzenia w P2, osobno malunek ściany i osobno przebieg farby.
- Pociągnięć pędzla na cokołach domów: mają znak listwy, a na stoku Kowalskiej sięgają 4 do 6 m, w jednym domu 12 m, więc są tam gładkie. Wraca w P3a-3.
- Malunku na drzwiach, cokołach przy drzwiach i markizach: mają własne materiały i zostają dla P3a-3.
- Granatu w oddali na `low`: nie ma tam głębi ekranu, więc panorama zostaje w śliwce. Kreska w oddali na `high` i `medium` dostaje barwę mgły jeszcze ze śliwką.
- Światła i mgły (P1d-2), mokrej ulicy (P1c), tynku z ubytkami i cegłą (P3a-3). Dlatego Neon Koi, deptak i dachy są nadal dużo ciemniejsze niż w wizji.
- Nowych zdjęć broni i kosztu klatki po ostatniej poprawce (ściany bez okien): zmienia tylko warunek w malunku ściany.
- Oceny lampionów z #2103 pod farbą: szkło idzie ze szyldami, więc ma znak „czyste”, ale zdjęć z farbą nie robiłem.
- Farby na oknach nadbudów z #2094: mają znak światła, więc pędzel ich nie dotyka, a okna kamienic biorą ćwierć farby.
- Odcień kabla łapie też inne rzeczy w tym samym kolorze: zostają bez farby.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01McRze6DNdAXwfbhXHmUAQM
